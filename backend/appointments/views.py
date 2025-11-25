from django.shortcuts import render
import datetime
from django.utils import timezone
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, filters, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from accounts.models import User, UserRole, Doctor
from accounts.permissions import IsRegistrarOrAdmin, IsDoctorOrRegistrarOrAdmin, IsOwnerOrStaff
from .models import Appointment, Blackout, AppointmentStatus, Notification, AppointmentNotificationType, AppointmentType, DoctorWorkTime, MedicalRecord, MedicalRecordEntry, Diagnosis, Prescription, Recommendation, TestReferral, Break, UrgentAppointment
from .serializers import (
    AppointmentSerializer, 
    BlackoutSerializer, 
    AvailableSlotSerializer,
    NotificationSerializer,
    AppointmentTypeSerializer,
    DoctorWorkTimeSerializer,
    MedicalRecordSerializer,
    MedicalRecordEntrySerializer,
    DiagnosisSerializer,
    PrescriptionSerializer,
    RecommendationSerializer,
    TestReferralSerializer,
    BreakSerializer,
    UrgentAppointmentSerializer
)
from accounts.serializers import DoctorSerializer

class DoctorListView(generics.ListAPIView):
    """Список всех врачей для выбора при записи на прием"""
    queryset = User.objects.filter(role=UserRole.DOCTOR, is_active=True)
    serializer_class = DoctorSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'patronymic', 'staff_profile__specialty']

class AppointmentListCreateView(generics.ListCreateAPIView):
    """Создание и получение списка записей на прием"""
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        # Базовый запрос
        base_queryset = Appointment.objects.all()
        
        # Фильтруем записи в зависимости от роли пользователя
        if self.request.user.role == UserRole.PATIENT:
            # Пациент видит только свои записи
            return base_queryset.filter(patient=self.request.user)
        elif self.request.user.role == UserRole.DOCTOR:
            # Врач видит только записи к нему
            try:
                doctor = Doctor.objects.get(user=self.request.user)
                base_queryset = base_queryset.filter(doctor=doctor)
            except Doctor.DoesNotExist:
                return Appointment.objects.none()
        # Регистратор и админ видят все записи
        
        # Фильтры из query params
        patient_id = self.request.query_params.get('patient_id')
        doctor_id = self.request.query_params.get('doctor_id')
        date = self.request.query_params.get('date')
        date_gte = self.request.query_params.get('date__gte')
        date_lte = self.request.query_params.get('date__lte')
        status = self.request.query_params.get('status')
        
        if patient_id:
            base_queryset = base_queryset.filter(patient_id=patient_id)
        if doctor_id:
            base_queryset = base_queryset.filter(doctor_id=doctor_id)
        if date:
            base_queryset = base_queryset.filter(appointment_time__date=date)
        if date_gte:
            base_queryset = base_queryset.filter(appointment_time__date__gte=date_gte)
        if date_lte:
            base_queryset = base_queryset.filter(appointment_time__date__lte=date_lte)
        if status:
            # поддержка фильтрации по нескольким статусам через запятую
            status_list = [s.strip() for s in status.split(',')]
            base_queryset = base_queryset.filter(status__in=status_list)
        
        return base_queryset.order_by('-created_at')
    
    def perform_create(self, serializer):
        if self.request.user.role == UserRole.PATIENT:
            serializer.save(patient=self.request.user, status=AppointmentStatus.PENDING)
        elif self.request.user.role in [UserRole.REGISTRAR]:
            serializer.save(registrar=self.request.user, status=AppointmentStatus.SCHEDULED)
        else:
            serializer.save()
            
        # Создаем уведомление для врача
        try:
            doctor = serializer.validated_data.get('doctor') or serializer.instance.doctor
            appointment = serializer.instance
            
            # Создаем уведомление для врача о новой записи
            Notification.objects.create(
                user=doctor.user,  # используем user поле из объекта Doctor
                notification_type=AppointmentNotificationType.NEW_APPOINTMENT,
                message=f"К вам записался пациент на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. "
                        f"Причина: {appointment.reason}",
                related_appointment=appointment
            )
            
            # Если пациент создает заявку, создаем одно глобальное уведомление для всех регистраторов
            if self.request.user.role == UserRole.PATIENT:
                Notification.objects.create(
                    user=None,
                    notification_type=AppointmentNotificationType.APPOINTMENT_REQUEST,
                    message=f"Новая заявка на прием от пациента {appointment.patient.get_full_name()} "
                            f"к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}",
                    related_appointment=appointment,
                    for_all_registrars=True
                )
        except Exception as e:
            print(f"Ошибка при создании уведомления: {e}")
            # Не позволяем ошибке уведомления прервать создание записи
            pass

class AppointmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление конкретной записи на прием"""
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer
    permission_classes = [IsOwnerOrStaff]
    
    def perform_update(self, serializer):
        # Сохраняем текущий статус для проверки изменений
        old_status = serializer.instance.status
        
        # Сохраняем запись
        appointment = serializer.save()
        
        # Если статус изменился, отправляем уведомления
        if old_status != appointment.status:
            try:
                # Отправляем уведомление пациенту при изменении статуса
                if appointment.status == AppointmentStatus.SCHEDULED and old_status == AppointmentStatus.PENDING:
                    # При подтверждении заявки
                    Notification.objects.create(
                        user=appointment.patient,
                        notification_type=AppointmentNotificationType.APPOINTMENT_CONFIRMED,
                        message=f"Ваша запись к врачу {appointment.doctor.get_full_name()} на "
                                f"{appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} подтверждена",
                        related_appointment=appointment
                    )
                elif appointment.status == AppointmentStatus.CANCELLED:
                    # При отмене заявки
                    Notification.objects.create(
                        user=appointment.patient,
                        notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                        message=f"Ваша запись к врачу {appointment.doctor.get_full_name()} на "
                                f"{appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} отменена",
                        related_appointment=appointment
                    )
            except Exception as e:
                print(f"Ошибка при создании уведомления: {e}")
                pass
    
    def perform_destroy(self, instance):
        # Вместо удаления просто меняем статус на "CANCELLED"
        instance.status = AppointmentStatus.CANCELLED
        instance.save()
        
        # Отправляем уведомление об отмене записи
        try:
            # Если запись отменяет не сам пациент, отправляем уведомление пациенту
            if self.request.user != instance.patient:
                Notification.objects.create(
                    user=instance.patient,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Ваша запись к врачу {instance.doctor.get_full_name()} на "
                            f"{instance.appointment_time.strftime('%d.%m.%Y %H:%M')} отменена",
                    related_appointment=instance
                )
            
            # Если запись отменяет пациент, отправляем уведомление врачу и регистратору
            else:
                # Уведомление врачу
                Notification.objects.create(
                    user=instance.doctor.user,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Пациент {instance.patient.get_full_name()} отменил запись на "
                            f"{instance.appointment_time.strftime('%d.%m.%Y %H:%M')}",
                    related_appointment=instance
                )
                
                # Если назначен конкретный регистратор, отправляем ему уведомление
                if instance.registrar:
                    Notification.objects.create(
                        user=instance.registrar,
                        notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                        message=f"Пациент {instance.patient.get_full_name()} отменил запись к "
                                f"врачу {instance.doctor.get_full_name()} на {instance.appointment_time.strftime('%d.%m.%Y %H:%M')}",
                        related_appointment=instance
                    )
                # Иначе отправляем уведомление всем регистраторам
                else:
                    registrars = User.objects.filter(role=UserRole.REGISTRAR, is_active=True)
                    for registrar in registrars:
                        Notification.objects.create(
                            user=registrar,
                            notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                            message=f"Пациент {instance.patient.get_full_name()} отменил запись к "
                                    f"врачу {instance.doctor.get_full_name()} на {instance.appointment_time.strftime('%d.%m.%Y %H:%M')}",
                            related_appointment=instance
                        )
        except Exception as e:
            print(f"Ошибка при создании уведомления при отмене: {e}")
            pass

class MyAppointmentsView(generics.ListAPIView):
    """Получение списка записей текущего пользователя"""
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        today = timezone.now().date()
        
        # Если пользователь - пациент
        if user.role == UserRole.PATIENT:
            queryset = Appointment.objects.filter(patient=user)
        # Если пользователь - врач
        elif user.role == UserRole.DOCTOR:
            # Получаем объект Doctor для текущего пользователя
            try:
                doctor = Doctor.objects.get(user=user)
                queryset = Appointment.objects.filter(doctor=doctor)
            except Doctor.DoesNotExist:
                # Если нет соответствующего Doctor объекта, возвращаем пустой QuerySet
                return Appointment.objects.none()
        # Если пользователь - регистратор или админ, возвращаем все записи
        else:
            queryset = Appointment.objects.all()
        
        # Фильтр по статусу
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Фильтр по прошедшим/будущим записям
        time_filter = self.request.query_params.get('time_filter', 'future')
        if time_filter == 'past':
            queryset = queryset.filter(appointment_time__date__lt=today)
        elif time_filter == 'future':
            queryset = queryset.filter(appointment_time__date__gte=today)
        elif time_filter == 'today':
            queryset = queryset.filter(appointment_time__date=today)
        elif time_filter == 'all':
            pass  # не фильтруем по дате
            
        # Сортируем по времени приема (прошедшие - по убыванию, будущие - по возрастанию)
        if time_filter == 'past':
            queryset = queryset.order_by('-appointment_time')
        else:
            queryset = queryset.order_by('appointment_time')
            
        return queryset

class DoctorAppointmentsView(generics.ListAPIView):
    """Получение списка записей для врача на конкретный день или диапазон дат"""
    serializer_class = AppointmentSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    
    def get_queryset(self):
        # Получаем параметры запроса
        date_str = self.request.query_params.get('date')
        date_gte = self.request.query_params.get('date__gte')
        date_lte = self.request.query_params.get('date__lte')
        doctor_id = self.request.query_params.get('doctor_id')
        
        # Если пользователь - врач и не указан doctor_id, берем doctor_id из модели Doctor
        if self.request.user.role == UserRole.DOCTOR and not doctor_id:
            try:
                doctor = Doctor.objects.get(user=self.request.user)
                doctor_id = doctor.doctor_id
            except Doctor.DoesNotExist:
                return Appointment.objects.none()
        
        if not doctor_id:
            # Если не указан doctor_id, возвращаем пустой QuerySet
            return Appointment.objects.none()
        
        queryset = Appointment.objects.filter(doctor_id=doctor_id)
        if date_str:
            queryset = queryset.filter(appointment_time__date=date_str)
        if date_gte:
            queryset = queryset.filter(appointment_time__date__gte=date_gte)
        if date_lte:
            queryset = queryset.filter(appointment_time__date__lte=date_lte)
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        ordering = self.request.query_params.get('ordering')
        if ordering:
            queryset = queryset.order_by(ordering)
        else:
            queryset = queryset.order_by('appointment_time')
        limit = self.request.query_params.get('limit')
        if limit:
            try:
                limit = int(limit)
                queryset = queryset[:limit]
            except Exception:
                pass
        return queryset

class BlackoutListCreateView(generics.ListCreateAPIView):
    """Создание и получение списка нерабочих дней"""
    serializer_class = BlackoutSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    
    def get_queryset(self):
        # Базовый запрос
        queryset = Blackout.objects.all()
        
        # Если пользователь - врач, показываем только его нерабочие дни и общие праздники
        if self.request.user.role == UserRole.DOCTOR:
            try:
                doctor = Doctor.objects.get(user=self.request.user)
                queryset = queryset.filter(
                    Q(doctor=doctor) | Q(doctor__isnull=True)
                )
            except Doctor.DoesNotExist:
                # Если нет соответствующего Doctor объекта, возвращаем только общие праздники
                queryset = queryset.filter(doctor__isnull=True)
            
        # Фильтры по параметрам запроса
        doctor_id = self.request.query_params.get('doctor_id')
        blackout_type = self.request.query_params.get('blackout_type')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if doctor_id:
            queryset = queryset.filter(
                Q(doctor_id=doctor_id) | Q(doctor__isnull=True)
            )
        if blackout_type:
            queryset = queryset.filter(blackout_type=blackout_type)
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
            
        # Сортируем по дате
        return queryset.order_by('date')
    
    def perform_create(self, serializer):
        # Если пользователь - врач и не указан doctor_id, устанавливаем его
        if self.request.user.role == UserRole.DOCTOR and 'doctor_id' not in serializer.validated_data:
            try:
                doctor = Doctor.objects.get(user=self.request.user)
                serializer.validated_data['doctor_id'] = doctor.doctor_id
            except Doctor.DoesNotExist:
                # Если нет соответствующего Doctor объекта, не устанавливаем doctor_id
                pass
            
        # Сохраняем запись
        blackout = serializer.save()
        
        # TODO: Отменяем все записи на эту дату

class BlackoutDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление конкретного нерабочего дня"""
    queryset = Blackout.objects.all()
    serializer_class = BlackoutSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]

class AvailableSlotsView(APIView):
    """Получение доступных слотов для записи к врачу на указанную дату"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        # Получаем параметры запроса
        doctor_id = request.query_params.get('doctor_id')
        user_id = request.query_params.get('user_id')  # Для обратной совместимости
        date_str = request.query_params.get('date')
        
        # Используем user_id, если doctor_id не указан
        if not doctor_id and user_id:
            doctor_id = user_id
        
        print(f"DEBUG: AvailableSlots request for doctor_id={doctor_id}, date={date_str}")
        
        if not doctor_id or not date_str:
            return Response(
                {"detail": "Необходимо указать doctor_id (или user_id) и date"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        try:
            date = datetime.datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError as e:
            print(f"DEBUG: Date format error: {e}")
            return Response(
                {"detail": "Неверный формат даты. Используйте YYYY-MM-DD"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Проверяем, существует ли врач
        try:
            # Ищем врача напрямую по doctor_id в модели Doctor
            doctor = Doctor.objects.get(doctor_id=doctor_id)
            print(f"DEBUG: Found doctor: {doctor.user.first_name} {doctor.user.last_name} (Doctor ID: {doctor.doctor_id})")
        except Doctor.DoesNotExist:
            print(f"DEBUG: Doctor with ID {doctor_id} not found")
            return Response(
                {"detail": f"Врач с ID {doctor_id} не найден"}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Проверяем, нет ли нерабочего дня
        if Blackout.objects.filter(
            Q(doctor=doctor) | Q(doctor__isnull=True), 
            date=date
        ).exists():
            print(f"DEBUG: Found blackout day for doctor_id={doctor_id}, date={date}")
            return Response(
                {"detail": "Нерабочий день"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Получаем день недели для указанной даты (0 - понедельник, 6 - воскресенье)
        weekday = date.weekday()
        
        # Получаем график работы врача на этот день недели
        try:
            work_time = DoctorWorkTime.objects.get(doctor=doctor, day_of_week=weekday)
            print(f"DEBUG: Found work time: from {work_time.start_time} to {work_time.end_time}")
        except DoctorWorkTime.DoesNotExist:
            print(f"DEBUG: No work time found for doctor_id={doctor_id}, day_of_week={weekday}")
            return Response(
                {"detail": "В этот день врач не принимает"}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            print(f"DEBUG: Work time lookup error: {e}")
            return Response(
                {"detail": "Ошибка при поиске графика работы"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Получаем все перерывы для этого врача и дня недели
        breaks = Break.objects.filter(doctor=doctor, day_of_week=weekday)
        
        # Получаем начало и конец рабочего дня
        start_dt = datetime.datetime.combine(date, work_time.start_time)
        end_dt = datetime.datetime.combine(date, work_time.end_time)
        
        # Создаем список всех возможных слотов (каждые 30 минут), исключая перерывы
        all_slots = []
        current_slot = start_dt
        while current_slot < end_dt:
            in_break = False
            for br in breaks:
                if br.start_time <= current_slot.time() < br.end_time:
                    in_break = True
                    break
            if not in_break:
                all_slots.append(current_slot)
            current_slot += datetime.timedelta(minutes=30)
        
        print(f"DEBUG: Generated {len(all_slots)} potential time slots (без перерывов)")
            
        # Получаем список занятых слотов
        try:
            busy_slots = Appointment.objects.filter(
                doctor=doctor,
                appointment_time__date=date,
                status=AppointmentStatus.SCHEDULED
            ).values_list('appointment_time', flat=True)
            print(f"DEBUG: Found {len(busy_slots)} busy slots")
            
            # Логируем тип и содержимое первого занятого слота
            if busy_slots:
                first_slot = busy_slots[0]
                print(f"DEBUG: First busy slot: {first_slot}, type: {type(first_slot)}")
                try:
                    print(f"DEBUG: First busy slot attributes - hour: {first_slot.hour}, minute: {first_slot.minute}")
                except Exception as attr_error:
                    print(f"DEBUG: Cannot access attributes of busy slot: {attr_error}")
        except Exception as e:
            print(f"DEBUG: Error looking up busy slots: {e}")
            busy_slots = []
        
        # Создаем список доступных слотов
        available_slots = []
        for slot in all_slots:
            # Работаем с локальным временем
            slot_is_busy = False
            for busy_slot in busy_slots:
                try:
                    # Универсальное приведение busy_slot к datetime
                    dt_busy_slot = None
                    if hasattr(busy_slot, 'hour') and hasattr(busy_slot, 'minute'):
                        dt_busy_slot = busy_slot
                    elif isinstance(busy_slot, str):
                        try:
                            # Пробуем fromisoformat (без Z)
                            dt_busy_slot = datetime.datetime.fromisoformat(busy_slot.replace('Z', ''))
                        except Exception as e:
                            print(f"DEBUG: fromisoformat не сработал для {busy_slot}: {e}")
                            try:
                                # Пробуем strptime
                                dt_busy_slot = datetime.datetime.strptime(busy_slot, '%Y-%m-%dT%H:%M:%S')
                            except Exception as e2:
                                print(f"DEBUG: strptime не сработал для {busy_slot}: {e2}")
                                continue
                    else:
                        print(f"DEBUG: Неизвестный тип busy_slot: {busy_slot}, type: {type(busy_slot)}")
                        continue
                    if dt_busy_slot and dt_busy_slot.hour == slot.hour and dt_busy_slot.minute == slot.minute:
                        slot_is_busy = True
                        break
                except Exception as e:
                    print(f"DEBUG: Ошибка при обработке busy_slot: {busy_slot}, type: {type(busy_slot)}, ошибка: {e}")
                    import traceback; traceback.print_exc()
            try:
                time_str = slot.strftime('%H:%M:%S')
            except Exception as format_error:
                print(f"DEBUG: Error formatting time: {format_error}")
                time_str = f"{slot.hour:02d}:{slot.minute:02d}:00"
            available_slots.append({
                'time': time_str,
                'is_available': not slot_is_busy
            })
        
        print(f"DEBUG: Returning {len(available_slots)} available slots")
            
        # Сериализуем результат
        serializer = AvailableSlotSerializer(available_slots, many=True)
        response_data = serializer.data
        
        # Обеспечиваем формат, ожидаемый на фронтенде
        response = {
            'results': response_data,
            'count': len(response_data)
        }
        
        return Response(response)

class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        is_read = self.request.query_params.get('is_read')
        user = self.request.user
        # Для регистратора: все уведомления для всех регистраторов или персональные
        if hasattr(user, 'role') and user.role == UserRole.REGISTRAR:
            queryset = Notification.objects.filter(
                Q(for_all_registrars=True) | Q(user=user)
            )
        else:
            queryset = Notification.objects.filter(user=user)
        # Фильтрация по прочитанности
        if is_read == 'true':
            queryset = queryset.filter(is_read=True)
        elif is_read == 'false':
            queryset = queryset.filter(is_read=False)
        elif is_read is None:
            queryset = queryset.filter(is_read=False)

        return queryset.order_by('-created_at')

class NotificationMarkReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        try:
            notification = Notification.objects.get(notification_id=pk)
        except Notification.DoesNotExist:
            return Response({'detail': 'Уведомление не найдено'}, status=404)

        # Если уведомление персональное (для любого пользователя)
        if notification.user == request.user:
            notification.is_read = True
            notification.save()
            return Response({'detail': 'Уведомление отмечено как прочитанное'})
        # Если уведомление глобальное для всех регистраторов
        elif notification.for_all_registrars and request.user.role == UserRole.REGISTRAR:
            if not notification.is_read:
                notification.is_read = True
                notification.save()
                return Response({'detail': 'Глобальное уведомление отмечено как прочитанное для всех'})
            else:
                return Response({'detail': 'Уведомление уже было отмечено как прочитанное'}, status=200)
        else:
            return Response({'detail': 'Нет доступа к этому уведомлению'}, status=403)

class NotificationMarkAllReadView(APIView):
    """Отметить все уведомления текущего пользователя как прочитанные"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        user = request.user
        # Отмечаем все персональные уведомления пользователя
        notifications = Notification.objects.filter(user=user, is_read=False)
        count = notifications.count()
        notifications.update(is_read=True)
        # Если регистратор — отмечаем все глобальные уведомления
        global_count = 0
        if hasattr(user, 'role') and user.role == UserRole.REGISTRAR:
            global_notifications = Notification.objects.filter(for_all_registrars=True, is_read=False)
            global_count = global_notifications.count()
            global_notifications.update(is_read=True)
        total = count + global_count
        if total > 0:
            return Response({'detail': f'Отмечено {total} уведомлений как прочитанные'})
        return Response({'detail': 'Нет непрочитанных уведомлений'})

class AppointmentConfirmView(APIView):
    """Подтверждение записи на прием регистратором или администратором"""
    permission_classes = [IsRegistrarOrAdmin]
    
    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, appointment_id=pk)
        
        # Логируем роль пользователя для отладки
        user_role = getattr(request.user, 'role', None)
        print(f"[AppointmentConfirmView] request.user.role = {user_role}")
        
        # Можно подтвердить только записи со статусом "На рассмотрении"
        if appointment.status != AppointmentStatus.PENDING:
            return Response(
                {"detail": "Можно подтвердить только заявки со статусом 'На рассмотрении'"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Сохраняем старый статус для отладки
        old_status = appointment.status
        print(f"[AppointmentConfirmView] old_status = {old_status}")
        
        # Изменяем статус на "Подтвержден" (используя SCHEDULED)
        appointment.status = AppointmentStatus.SCHEDULED
        
        # Если пользователь - регистратор (без учета регистра), устанавливаем его как регистратора записи
        if user_role and str(user_role).lower() == 'registrar':
            appointment.registrar = request.user
        
        appointment.save()
        print(f"[AppointmentConfirmView] new_status = {appointment.status}")
        
        try:
            # Отправляем уведомление пациенту
            Notification.objects.create(
                user=appointment.patient,
                notification_type=AppointmentNotificationType.APPOINTMENT_CONFIRMED,
                message=f"Ваша запись к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} подтверждена",
                related_appointment=appointment
            )
            
            # Отправляем уведомление врачу о подтверждённой записи
            Notification.objects.create(
                user=appointment.doctor.user,
                notification_type=AppointmentNotificationType.APPOINTMENT_CONFIRMED,
                message=f"Запись пациента {appointment.patient.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} подтверждена",
                related_appointment=appointment
            )
        except Exception as e:
            print(f"Ошибка при создании уведомления: {e}")
            # Не прерываем процесс из-за ошибки при отправке уведомления
            pass
        
        return Response({"detail": "Запись подтверждена", "old_status": old_status, "new_status": appointment.status})

class AppointmentCancelView(APIView):
    """Отмена записи на прием"""
    permission_classes = [IsOwnerOrStaff]
    
    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, appointment_id=pk)
        print(f"[AppointmentCancelView] Получен запрос на отмену записи {pk} от пользователя {request.user.email} с ролью {request.user.role}")
        
        # Нельзя отменить уже отмененную запись
        if appointment.status == AppointmentStatus.CANCELLED:
            return Response(
                {"detail": "Запись уже отменена"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Нельзя отменить завершенную запись
        if appointment.status == AppointmentStatus.ATTENDED:
            return Response(
                {"detail": "Нельзя отменить завершенную запись"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Сохраняем текущий статус для отправки уведомлений
        old_status = appointment.status
        print(f"[AppointmentCancelView] Текущий статус записи: {old_status}")
        
        # Изменяем статус на "Отменен"
        appointment.status = AppointmentStatus.CANCELLED
        
        # Если пользователь - регистратор, устанавливаем его как регистратора записи
        user_role = getattr(request.user, 'role', None)
        if user_role and str(user_role).lower() == 'registrar':
            appointment.registrar = request.user
            print(f"[AppointmentCancelView] Установлен регистратор: {request.user.email}")
        
        # Если есть причина отмены, записываем её в поле comment
        if 'reason' in request.data and request.data['reason']:
            appointment.comment = request.data['reason']
            print(f"[AppointmentCancelView] Причина отмены: {request.data['reason']}")
        else:
            print(f"[AppointmentCancelView] Причина отмены не указана. request.data: {request.data}")
            
        appointment.save()
        print(f"[AppointmentCancelView] Запись сохранена, новый статус: {appointment.status}")
        
        # Отправляем уведомления в зависимости от того, кто отменяет запись
        try:
            reason = request.data.get('reason', 'Причина не указана')
            print(f"[AppointmentCancelView] Роль пользователя: {request.user.role}")
            print(f"[AppointmentCancelView] appointment.patient: {appointment.patient} (id={getattr(appointment.patient, 'id', None)}, email={getattr(appointment.patient, 'email', None)})")
            print(f"[AppointmentCancelView] appointment.status: {appointment.status}, old_status: {old_status}")
            # Если запись отменяет регистратор или администратор - отправляем уведомление пациенту и врачу
            if request.user.role in [UserRole.REGISTRAR]:
                print(f"[AppointmentCancelView] Отмена записи регистратором/администратором. Создаём уведомление для пациента...")
                notification = Notification.objects.create(
                    user=appointment.patient,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Ваша запись к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} отклонена. Причина: {reason}",
                    related_appointment=appointment
                )
                print(f"[AppointmentCancelView] Создано уведомление для пациента: {notification.notification_id}")
                # Уведомление врачу
                notification = Notification.objects.create(
                    user=appointment.doctor.user,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Запись пациента {appointment.patient.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} отменена регистратором. Причина: {reason}",
                    related_appointment=appointment
                )
                print(f"[AppointmentCancelView] Создано уведомление для врача: {notification.notification_id}")
            # Если запись отменяет пациент - отправляем уведомление регистратору и врачу
            elif request.user.role == UserRole.PATIENT:
                print(f"[AppointmentCancelView] Отмена записи пациентом. Создаём уведомление для врача...")
                Notification.objects.create(
                    user=appointment.doctor.user,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Пациент {appointment.patient.get_full_name()} отменил запись на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. Причина: {reason}",
                    related_appointment=appointment
                )
                # Если запись была подтверждена, уведомляем либо назначенного регистратора, либо всех регистраторов
                if old_status == AppointmentStatus.SCHEDULED:
                    if appointment.registrar:
                        Notification.objects.create(
                            user=appointment.registrar,
                            notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                            message=f"Пациент {appointment.patient.get_full_name()} отменил запись к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. Причина: {reason}",
                            related_appointment=appointment
                        )
                    else:
                        registrars = User.objects.filter(role=UserRole.REGISTRAR, is_active=True)
                        for registrar in registrars:
                            Notification.objects.create(
                                user=registrar,
                                notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                                message=f"Пациент {appointment.patient.get_full_name()} отменил запись к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. Причина: {reason}",
                                related_appointment=appointment
                            )
            # Если запись отменяет врач - отправляем уведомление пациенту и регистратору
            elif request.user.role == UserRole.DOCTOR:
                print(f"[AppointmentCancelView] Отмена записи врачом. Создаём уведомление для пациента...")
                Notification.objects.create(
                    user=appointment.patient,
                    notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                    message=f"Ваша запись к врачу {appointment.doctor.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')} отменена врачом. Причина: {reason}",
                    related_appointment=appointment
                )
                if appointment.registrar:
                    Notification.objects.create(
                        user=appointment.registrar,
                        notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                        message=f"Врач {appointment.doctor.get_full_name()} отменил запись пациента {appointment.patient.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. Причина: {reason}",
                        related_appointment=appointment
                    )
                else:
                    registrars = User.objects.filter(role=UserRole.REGISTRAR, is_active=True)
                    for registrar in registrars:
                        Notification.objects.create(
                            user=registrar,
                            notification_type=AppointmentNotificationType.APPOINTMENT_DECLINED,
                            message=f"Врач {appointment.doctor.get_full_name()} отменил запись пациента {appointment.patient.get_full_name()} на {appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}. Причина: {reason}",
                            related_appointment=appointment
                        )
        except Exception as e:
            print(f"[AppointmentCancelView] Ошибка при создании уведомления: {e}")
            import traceback
            traceback.print_exc()
            # Не прерываем процесс из-за ошибки при отправке уведомления
            pass
        
        return Response({"detail": "Запись отменена", "status": appointment.status})

class AppointmentTypeListView(generics.ListAPIView):
    """Получение списка всех типов приемов"""
    queryset = AppointmentType.objects.filter(is_active=True)
    serializer_class = AppointmentTypeSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'description']

class DoctorWorkTimeListCreateView(generics.ListCreateAPIView):
    """Создание и получение списка графиков работы врачей"""
    serializer_class = DoctorWorkTimeSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    
    def get_queryset(self):
        # Фильтр по врачу (если указан)
        doctor_id = self.request.query_params.get('doctor_id')
        # Фильтр по дню недели
        day_of_week = self.request.query_params.get('day_of_week')
        
        # Строим базовый запрос
        queryset = DoctorWorkTime.objects.all()
        
        # Если указан врач, фильтруем по нему
        if doctor_id:
            queryset = queryset.filter(doctor_id=doctor_id)
        
        # Если указан день недели, фильтруем по нему
        if day_of_week is not None:
            try:
                day_of_week_int = int(day_of_week)
                queryset = queryset.filter(day_of_week=day_of_week_int)
            except ValueError:
                pass  # Если не число, игнорируем фильтр
        
        # Сортируем по дню недели и времени начала
        return queryset.order_by('day_of_week', 'start_time')

class DoctorWorkTimeDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление конкретного графика работы"""
    queryset = DoctorWorkTime.objects.all()
    serializer_class = DoctorWorkTimeSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    lookup_field = 'work_time_id'
    
    def perform_destroy(self, instance):
        # Проверяем, есть ли записи на это расписание
        if Appointment.objects.filter(doctor_work_time=instance, status=AppointmentStatus.SCHEDULED).exists():
            # Запрещаем удаление расписания с активными записями
            raise serializers.ValidationError(
                "Невозможно удалить график работы с активными записями на прием"
            )
        instance.delete()

class DoctorWorkTimeListByDoctorView(generics.ListAPIView):
    """Получение графика работы конкретного врача"""
    serializer_class = DoctorWorkTimeSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        doctor_id = self.kwargs['doctor_id']
        # Фильтр по дню недели
        day_of_week = self.request.query_params.get('day_of_week')
        
        # Строим базовый запрос
        queryset = DoctorWorkTime.objects.filter(doctor_id=doctor_id)
        
        # Если указан день недели, фильтруем по нему
        if day_of_week is not None:
            try:
                day_of_week_int = int(day_of_week)
                queryset = queryset.filter(day_of_week=day_of_week_int)
            except ValueError:
                pass  # Если не число, игнорируем фильтр
        
        # Сортируем по дню недели и времени начала
        return queryset.order_by('day_of_week', 'start_time')

class MedicalRecordView(generics.RetrieveAPIView):
    """Просмотр медицинской карты пациента по patient_id (для врача или самого пациента)"""
    serializer_class = MedicalRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        patient_id = self.kwargs.get('patient_id')
        user = self.request.user
        if user.role == UserRole.DOCTOR or user.role == UserRole.REGISTRAR or user.user_id == patient_id:
            return get_object_or_404(MedicalRecord, patient__user_id=patient_id)
        raise ValidationError('Нет доступа к медицинской карте')

class MedicalRecordEntryListCreateView(generics.ListCreateAPIView):
    """Список и создание записей в медицинской карте (только для врача)"""
    serializer_class = MedicalRecordEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        record_id = self.kwargs.get('record_id')
        return MedicalRecordEntry.objects.filter(medical_record__record_id=record_id)

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != UserRole.DOCTOR:
            raise ValidationError('Только врач может добавлять записи в карту')
        record_id = self.kwargs.get('record_id')
        medical_record = get_object_or_404(MedicalRecord, record_id=record_id)
        
        # Обрабатываем appointment
        appointment_id = self.request.data.get('appointment')
        appointment = None
        if appointment_id:
            try:
                appointment = Appointment.objects.get(appointment_id=appointment_id)
                # Проверяем, что врач совпадает
                if appointment.doctor.user != user:
                    raise ValidationError('Указанный прием не принадлежит текущему врачу')
                # Проверяем, что пациент совпадает с медкартой
                if appointment.patient != medical_record.patient:
                    raise ValidationError('Указанный прием не принадлежит данному пациенту')
            except Appointment.DoesNotExist:
                raise ValidationError(f'Прием с ID {appointment_id} не найден')
        
        serializer.save(
            medical_record=medical_record,
            doctor=user.doctor,
            visit_date=timezone.now(),
            appointment=appointment
        )

class MedicalRecordEntryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = MedicalRecordEntry.objects.all()
    serializer_class = MedicalRecordEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'entry_id'

class DiagnosisCreateView(generics.CreateAPIView):
    serializer_class = DiagnosisSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != UserRole.DOCTOR:
            raise ValidationError('Только врач может добавлять диагнозы')
        entry_id = self.kwargs.get('entry_id')
        entry = get_object_or_404(MedicalRecordEntry, entry_id=entry_id)
        serializer.save(entry=entry)

class PrescriptionCreateView(generics.CreateAPIView):
    serializer_class = PrescriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != UserRole.DOCTOR:
            raise ValidationError('Только врач может добавлять назначения')
        entry_id = self.kwargs.get('entry_id')
        entry = get_object_or_404(MedicalRecordEntry, entry_id=entry_id)
        serializer.save(entry=entry)

class RecommendationCreateView(generics.CreateAPIView):
    serializer_class = RecommendationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != UserRole.DOCTOR:
            raise ValidationError('Только врач может добавлять рекомендации')
        entry_id = self.kwargs.get('entry_id')
        entry = get_object_or_404(MedicalRecordEntry, entry_id=entry_id)
        serializer.save(entry=entry)

class TestReferralCreateView(generics.CreateAPIView):
    """Создание направления на анализы (только для врача)"""
    serializer_class = TestReferralSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        # Проверяем, что пользователь - врач
        if self.request.user.role != UserRole.DOCTOR:
            raise ValidationError("Только врач может создавать направления на анализы")
        entry_id = self.kwargs.get('entry_id')
        entry = get_object_or_404(MedicalRecordEntry, entry_id=entry_id)
        serializer.save(entry=entry)

class CompleteAppointmentView(APIView):
    """Завершение приема пациента - установка статуса ATTENDED"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        # Проверяем, что пользователь - врач
        if request.user.role != UserRole.DOCTOR:
            return Response(
                {"error": "Только врач может завершить прием"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            # Получаем запись на прием
            appointment = Appointment.objects.get(appointment_id=pk)
            
            # Получаем врача текущего пользователя
            doctor = Doctor.objects.get(user=request.user)
            
            # Проверяем, что запись назначена этому врачу
            if appointment.doctor != doctor:
                return Response(
                    {"error": "Вы можете завершать только свои приемы"},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Проверяем текущий статус
            if appointment.status == AppointmentStatus.ATTENDED:
                return Response(
                    {"error": "Прием уже завершен"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Обновляем статус
            appointment.status = AppointmentStatus.ATTENDED
            appointment.save()
            
            # Возвращаем обновленную запись
            serializer = AppointmentSerializer(appointment)
            return Response(serializer.data)
            
        except Appointment.DoesNotExist:
            return Response(
                {"error": "Запись на прием не найдена"},
                status=status.HTTP_404_NOT_FOUND
            )
        except Doctor.DoesNotExist:
            return Response(
                {"error": "Профиль врача не найден"},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class MedicalRecordCreateView(generics.CreateAPIView):
    serializer_class = MedicalRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        patient_id = self.request.data.get('patient')
        if not patient_id:
            raise ValidationError('Не указан patient')
        if MedicalRecord.objects.filter(patient__user_id=patient_id).exists():
            raise ValidationError('Медкарта для этого пациента уже существует')
        patient = User.objects.get(user_id=patient_id, role=UserRole.PATIENT)
        serializer.save(patient=patient)

# --- Break API ---
class BreakListCreateView(generics.ListCreateAPIView):
    serializer_class = BreakSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    def get_queryset(self):
        doctor_id = self.request.query_params.get('doctor_id')
        qs = Break.objects.all()
        if doctor_id:
            qs = qs.filter(doctor__doctor_id=doctor_id)
        return qs
    def perform_create(self, serializer):
        doctor_id = self.request.data.get('doctor_id')
        doctor = Doctor.objects.get(doctor_id=doctor_id)
        serializer.save(doctor=doctor)

class BreakDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Break.objects.all()
    serializer_class = BreakSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    lookup_field = 'break_id'

# --- UrgentAppointment API ---
class UrgentAppointmentListCreateView(generics.ListCreateAPIView):
    serializer_class = UrgentAppointmentSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    def get_queryset(self):
        doctor_id = self.request.query_params.get('doctor_id')
        qs = UrgentAppointment.objects.all()
        if doctor_id:
            qs = qs.filter(doctor__doctor_id=doctor_id)
        return qs
    def perform_create(self, serializer):
        doctor_id = self.request.data.get('doctor_id')
        doctor = Doctor.objects.get(doctor_id=doctor_id)
        serializer.save(doctor=doctor)

class UrgentAppointmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = UrgentAppointment.objects.all()
    serializer_class = UrgentAppointmentSerializer
    permission_classes = [IsDoctorOrRegistrarOrAdmin]
    lookup_field = 'urgent_id'

# Функция для автоматического обновления статуса записей на 'noshow'
def check_and_update_missed_appointments():
    """
    Проверяет все записи со статусом 'scheduled' у которых дата приёма уже прошла на 24+ часа,
    и меняет их статус на 'noshow' (неявка).
    
    Эта функция должна запускаться регулярно, например, через cron или celery.
    """
    now = timezone.now()
    yesterday = now - datetime.timedelta(hours=24)
    
    # Находим все записи со статусом 'scheduled', у которых время приёма прошло больше 24 часов назад
    missed_appointments = Appointment.objects.filter(
        status=AppointmentStatus.SCHEDULED,
        appointment_time__lt=yesterday
    )
    
    updated_count = 0
    for appointment in missed_appointments:
        appointment.status = AppointmentStatus.NOSHOW
        appointment.save()
        
        # Опционально: создаём уведомление о неявке для пациента
        try:
            Notification.objects.create(
                user=appointment.patient,
                notification_type=AppointmentNotificationType.APPOINTMENT_MISSED,
                message=f"Вы не явились на приём к врачу {appointment.doctor.get_full_name()} " 
                        f"{appointment.appointment_time.strftime('%d.%m.%Y %H:%M')}",
                related_appointment=appointment
            )
        except Exception as e:
            print(f"Ошибка при создании уведомления о неявке: {e}")
        
        updated_count += 1
    
    print(f"Обновлено {updated_count} записей со статусом 'неявка'")
    return updated_count

# Это класс для ручного запуска проверки (только для отладки)
class CheckMissedAppointmentsView(APIView):
    """Ручной запуск проверки неявок (только для администраторов)"""
    permission_classes = [permissions.IsAdminUser]
    
    def post(self, request):
        count = check_and_update_missed_appointments()
        return Response({
            "detail": f"Обновлено {count} записей со статусом 'неявка'"
        })

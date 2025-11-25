from django.db import connection
from django.shortcuts import get_object_or_404
from django.db.models import Count, Sum, Q, F, Case, When, Value, IntegerField
from django.utils import timezone
from datetime import timedelta
from rest_framework import generics, permissions, filters, status
from rest_framework.views import APIView
from rest_framework.response import Response
from accounts.models import User, UserRole
from accounts.permissions import IsRegistrarOrAdmin, IsDoctor, IsPatient
from appointments.models import Appointment, AppointmentStatus, AppointmentType
from lab_results.models import LabResult, LabResultStatus
from .models import DashboardStatistics, ActionLog
from .serializers import DashboardStatisticsSerializer, ActionLogSerializer

class DashboardStatisticsView(generics.ListAPIView):
    """Получение статистики для всех врачей"""
    serializer_class = DashboardStatisticsSerializer
    permission_classes = [IsRegistrarOrAdmin]
    
    def get_queryset(self):
        # Возвращаем данные из материализованного представления
        return DashboardStatistics.objects.all().order_by('-appointments_month')

class DoctorStatisticsView(generics.RetrieveAPIView):
    """Получение статистики для конкретного врача"""
    serializer_class = DashboardStatisticsSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'doctor_id'
    
    def get_object(self):
        doctor_id = self.kwargs['doctor_id']
        
        # Проверяем доступ: либо свои данные, либо доступ администратора/регистратора
        if (str(self.request.user.user_id) != doctor_id and 
            self.request.user.role not in [UserRole.REGISTRAR] and 
            not self.request.user.is_staff):
            self.permission_denied(
                self.request, 
                message="У вас нет прав для просмотра статистики этого врача"
            )
        
        # Возвращаем данные из материализованного представления
        return get_object_or_404(DashboardStatistics, doctor_id=doctor_id)

class DashboardSummaryView(APIView):
    """Получение общей статистики системы"""
    permission_classes = [IsRegistrarOrAdmin]
    
    def get(self, request):
        today = timezone.now().date()
        
        # Получаем общую статистику по записям
        total_appointments = Appointment.objects.count()
        appointments_today = Appointment.objects.filter(
            appointment_time__date=today,
            status=AppointmentStatus.SCHEDULED
        ).count()
        
        # Получаем статистику по пациентам
        total_patients = User.objects.filter(role=UserRole.PATIENT).count()
        active_patients = Appointment.objects.filter(
            status=AppointmentStatus.SCHEDULED,
            appointment_time__date__gte=today
        ).values('patient_id').distinct().count()
        
        # Получаем статистику по врачам
        total_doctors = User.objects.filter(role=UserRole.DOCTOR).count()
        active_doctors = Appointment.objects.filter(
            status=AppointmentStatus.SCHEDULED,
            appointment_time__date__gte=today
        ).values('doctor_id').distinct().count()
        
        # Получаем статистику по результатам анализов
        total_lab_results = LabResult.objects.count()
        pending_lab_results = LabResult.objects.filter(
            status=LabResultStatus.PENDING
        ).count()
        ready_lab_results = LabResult.objects.filter(
            status=LabResultStatus.READY
        ).count()
        
        # Формируем ответ
        data = {
            'appointments': {
                'total': total_appointments,
                'today': appointments_today,
            },
            'patients': {
                'total': total_patients,
                'active': active_patients,
            },
            'doctors': {
                'total': total_doctors,
                'active': active_doctors,
            },
            'lab_results': {
                'total': total_lab_results,
                'pending': pending_lab_results,
                'ready': ready_lab_results,
            }
        }
        
        return Response(data)

class ActionLogListView(generics.ListAPIView):
    """Получение списка логов действий"""
    serializer_class = ActionLogSerializer
    permission_classes = [IsRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['action_type', 'description', 'ip_address']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Базовый запрос с загрузкой связанных пользователей
        queryset = ActionLog.objects.select_related('user').all()
        
        # Фильтры по параметрам запроса
        user_id = self.request.query_params.get('user_id')
        action_type = self.request.query_params.get('action_type')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if user_id:
            queryset = queryset.filter(user__user_id=user_id)
        if action_type:
            queryset = queryset.filter(action_type=action_type)
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)
        
        return queryset

class RefreshStatisticsView(APIView):
    """Обновление материализованного представления со статистикой"""
    permission_classes = [IsRegistrarOrAdmin]
    
    def post(self, request):
        try:
            # Используем функцию из tasks.py для обновления материализованного представления
            from .tasks import force_refresh_materialized_view
            success = force_refresh_materialized_view()
            
            if success:
                return Response(
                    {"detail": "Статистика успешно обновлена"}, 
                    status=status.HTTP_200_OK
                )
            else:
                return Response(
                    {"detail": "Ошибка при обновлении статистики"}, 
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        except Exception as e:
            return Response(
                {"detail": f"Ошибка при обновлении статистики: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class CurrentDoctorStatisticsView(APIView):
    """Получение статистики для текущего врача"""
    permission_classes = [IsDoctor]
    
    def get(self, request):
        # Проверяем, что пользователь является врачом
        if request.user.role != UserRole.DOCTOR:
            return Response(
                {"detail": "Только врачи могут просматривать эту статистику"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        doctor_id = request.user.user_id
        today = timezone.now().date()
        
        # Всегда считаем статистику вручную для получения актуальных данных
        # Получаем количество записей на сегодня
        appointments_today = Appointment.objects.filter(
            doctor_id=doctor_id,
            appointment_time__date=today,
            status=AppointmentStatus.SCHEDULED
        ).count()
        
        # Получаем количество записей на текущую неделю
        start_of_week = today - timedelta(days=today.weekday())
        end_of_week = start_of_week + timedelta(days=6)
        appointments_week = Appointment.objects.filter(
            doctor_id=doctor_id,
            appointment_time__date__gte=start_of_week,
            appointment_time__date__lte=end_of_week,
            status=AppointmentStatus.SCHEDULED
        ).count()
        
        # Получаем количество записей на текущий месяц
        current_month_start = today.replace(day=1)
        if today.month == 12:
            next_month = today.replace(year=today.year + 1, month=1, day=1)
        else:
            next_month = today.replace(month=today.month + 1, day=1)
        
        appointments_month = Appointment.objects.filter(
            doctor_id=doctor_id,
            appointment_time__date__gte=current_month_start,
            appointment_time__date__lt=next_month,
            status=AppointmentStatus.SCHEDULED
        ).count()
        
        data = {
            'doctor_id': str(doctor_id),
            'doctor_name': f"{request.user.first_name} {request.user.last_name}",
            'appointments_today': appointments_today,
            'appointments_week': appointments_week,
            'appointments_month': appointments_month
        }
        
        # Добавляем данные о результатах анализов для пациентов врача
        pending_lab_results = LabResult.objects.filter(
            Q(doctor_id=doctor_id) | Q(appointment__doctor_id=doctor_id),
            status=LabResultStatus.PENDING
        ).count()
        
        # Готовые анализы за сегодня
        ready_lab_results_today = LabResult.objects.filter(
            Q(doctor_id=doctor_id) | Q(appointment__doctor_id=doctor_id),
            status=LabResultStatus.READY,
            updated_at__date=today
        ).count()
        
        # Готовые анализы за вчера
        yesterday = today - timedelta(days=1)
        ready_lab_results_yesterday = LabResult.objects.filter(
            Q(doctor_id=doctor_id) | Q(appointment__doctor_id=doctor_id),
            status=LabResultStatus.READY,
            updated_at__date=yesterday
        ).count()
        
        data['pending_lab_results'] = pending_lab_results
        data['ready_lab_results_today'] = ready_lab_results_today
        data['ready_lab_results_yesterday'] = ready_lab_results_yesterday
        
        # Добавим отладочную информацию в ответ
        data['debug'] = {
            'today': str(today),
            'start_of_week': str(start_of_week),
            'end_of_week': str(end_of_week),
            'current_month_start': str(current_month_start),
            'next_month': str(next_month)
        }
        
        return Response(data)

class PatientStatisticsView(APIView):
    """Получение статистики для текущего пациента"""
    permission_classes = [IsPatient]
    
    def get(self, request):
        # Проверяем, что пользователь является пациентом
        if request.user.role != UserRole.PATIENT:
            return Response(
                {"detail": "Только пациенты могут просматривать эту статистику"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        patient_id = request.user.user_id
        today = timezone.now().date()
        
        # Получаем общее количество посещений
        total_appointments = Appointment.objects.filter(
            patient_id=patient_id
        ).count()
        
        # Получаем данные о ближайшем приеме
        next_appointment = Appointment.objects.filter(
            patient_id=patient_id,
            appointment_time__date__gte=today,
            status=AppointmentStatus.SCHEDULED
        ).order_by('appointment_time').first()
        
        # Проверяем наличие модели LabResult и связь с пациентом
        try:
            # Получаем количество новых результатов анализов за сегодня (без фильтра по viewed)
            new_lab_results = LabResult.objects.filter(
                (Q(patient_id=patient_id) | Q(appointment__patient_id=patient_id)),
                status=LabResultStatus.READY,
                updated_at__date=today
            ).count()
        except Exception as e:
            print(f"Ошибка при получении данных о результатах анализов: {str(e)}")
            new_lab_results = 0
        
        # Формируем ответ
        data = {
            'patient_id': str(patient_id),
            'total_appointments': total_appointments,
            'new_lab_results': new_lab_results,
            'debug': {
                'today': str(today)
            }
        }
        
        # Добавляем информацию о ближайшем приеме, если есть
        if next_appointment:
            data['next_appointment'] = {
                'appointment_id': str(next_appointment.appointment_id),
                'appointment_time': next_appointment.appointment_time,
                'doctor_name': f"{next_appointment.doctor.user.first_name} {next_appointment.doctor.user.last_name}"
            }
            
            # Добавляем специализацию врача, если доступна
            try:
                if hasattr(next_appointment.doctor, 'specialization') and next_appointment.doctor.specialization:
                    data['next_appointment']['specialization'] = next_appointment.doctor.specialization.name
            except:
                # Если не удалось получить специализацию, просто пропускаем это поле
                pass
        
        return Response(data)

class TopDoctorsView(APIView):
    """Получение списка врачей с наибольшим количеством приемов"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        limit = int(request.query_params.get('limit', 5))
        today = timezone.now().date()
        
        # Получаем статистику по врачам за последний месяц
        start_date = today - timedelta(days=30)
        
        doctors = User.objects.filter(
            role=UserRole.DOCTOR,
            appointment_doctor__appointment_time__date__gte=start_date,
            appointment_doctor__status=AppointmentStatus.ATTENDED
        ).annotate(
            appointments_count=Count('appointment_doctor')
        ).order_by('-appointments_count')[:limit]
        
        # Формируем ответ
        data = []
        for doctor in doctors:
            doctor_data = {
                'doctor_id': str(doctor.user_id),
                'name': f"{doctor.first_name} {doctor.last_name}",
                'appointments_count': doctor.appointments_count,
                'specialization': doctor.doctor_profile.specialization if hasattr(doctor, 'doctor_profile') else None
            }
            data.append(doctor_data)
        
        return Response(data)

class AppointmentTypeStatsView(APIView):
    """Получение статистики по типам записей на прием"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        # Проверяем наличие записей с типами
        if Appointment.objects.filter(appointment_type__isnull=False).exists():
            # Получаем статистику по типам приемов
            appointment_stats = Appointment.objects.filter(
                appointment_type__isnull=False
            ).values(
                'appointment_type__id',
                'appointment_type__name'
            ).annotate(
                count=Count('appointment_id')
            ).order_by('-count')
            
            # Формируем ответ
            data = [
                {
                    'id': stat['appointment_type__id'],
                    'type': stat['appointment_type__name'],
                    'count': stat['count']
                }
                for stat in appointment_stats
            ]
        else:
            # Если записей с типами нет, возвращаем распределение по статусам
            appointment_stats = Appointment.objects.values(
                'status'
            ).annotate(
                count=Count('appointment_id')
            ).order_by('-count')
            
            data = [
                {
                    'id': None,
                    'type': dict(AppointmentStatus.choices).get(stat['status'], 'Неизвестно'),
                    'count': stat['count']
                }
                for stat in appointment_stats
            ]
        
        return Response(data)

class AppointmentTimeStatsView(APIView):
    """Получение статистики по времени записей на прием"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        period = request.query_params.get('period', 'month')
        today = timezone.now().date()
        
        # Определяем временной интервал в зависимости от периода
        if period == 'day':
            start_date = today
            date_format = '%H:00'  # Час
            date_extract = 'hour'
        elif period == 'week':
            start_date = today - timedelta(days=7)
            date_format = '%a'  # День недели
            date_extract = 'dow'
        elif period == 'year':
            start_date = today.replace(month=1, day=1)
            date_format = '%b'  # Месяц
            date_extract = 'month'
        else:  # month по умолчанию
            start_date = today.replace(day=1)
            date_format = '%d'  # День
            date_extract = 'day'
        
        # Используем сырой SQL запрос для форматирования даты
        with connection.cursor() as cursor:
            cursor.execute(f'''
                SELECT 
                    TO_CHAR(appointment_time, %s) as time_period,
                    COUNT(*) as count
                FROM 
                    appointments_appointment
                WHERE 
                    appointment_time::date >= %s
                GROUP BY 
                    time_period
                ORDER BY 
                    time_period
            ''', [date_format, start_date])
            
            rows = cursor.fetchall()
        
        # Формируем ответ
        data = [
            {
                'period': row[0],
                'count': row[1]
            }
            for row in rows
        ]
        
        return Response(data)

class AppointmentsByWeekdayView(APIView):
    """Получение количества записей на прием по дням недели"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        # Получаем количество записей по дням недели
        with connection.cursor() as cursor:
            cursor.execute('''
                SELECT 
                    EXTRACT(DOW FROM appointment_time) as weekday,
                    COUNT(*) as count
                FROM 
                    appointments_appointment
                GROUP BY 
                    weekday
                ORDER BY 
                    weekday
            ''')
            
            rows = cursor.fetchall()
        
        # Создаем словарь для удобного сопоставления
        weekdays = {
            0: 'Воскресенье',
            1: 'Понедельник',
            2: 'Вторник',
            3: 'Среда',
            4: 'Четверг',
            5: 'Пятница',
            6: 'Суббота',
        }
        
        # Формируем ответ
        data = [
            {
                'weekday': weekdays[int(row[0])],
                'count': row[1]
            }
            for row in rows
        ]
        
        return Response(data)

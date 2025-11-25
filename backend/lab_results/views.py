from django.shortcuts import render, get_object_or_404
from django.utils import timezone
from django.db.models import Count, Q
from rest_framework import generics, filters, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from accounts.models import User, UserRole
from accounts.permissions import (
    IsLabStaffOrRegistrarOrAdmin, 
    IsRegistrarOrAdmin, 
    IsOwnerOrStaff
)
from .models import LabResult, PatientFile, Notification, LabResultStatus, NotificationType, LabTestType, LabResultHistory
from .serializers import LabResultSerializer, PatientFileSerializer, NotificationSerializer, LabTestTypeSerializer, LabResultHistorySerializer
from django.http import HttpResponse
from appointments.models import TestReferral
from appointments.serializers import TestReferralSerializer
from rest_framework.permissions import IsAuthenticated

def create_notification_if_not_exists(user, notification_type, message, related_entity=None, related_id=None):
    """
    Создает уведомление для пользователя, если такого уведомления еще нет.
    Предотвращает дублирование уведомлений для одного и того же события.
    
    Args:
        user: Пользователь, которому нужно отправить уведомление
        notification_type: Тип уведомления (из NotificationType)
        message: Текст сообщения
        related_entity: Связанная сущность (например, 'lab_result')
        related_id: ID связанной сущности
    
    Returns:
        Созданное уведомление или None, если уведомление уже существует
    """
    
    # Проверяем, есть ли похожее уведомление за последние 5 минут
    five_minutes_ago = timezone.now() - timezone.timedelta(minutes=5)
    
    # Базовый фильтр по пользователю и типу уведомления
    filters = {
        'user': user,
        'notification_type': notification_type,
        'created_at__gte': five_minutes_ago
    }
    
    # Если это связано с результатом анализа и у нас есть ID
    if related_entity and related_id:
        # Мы могли бы добавить дополнительные поля в модель Notification
        # для хранения связанных сущностей, но пока ищем по тексту
        existing_notifications = Notification.objects.filter(**filters)
        
        # Проверка, есть ли уведомление с похожим текстом,
        # которое могло быть создано для этой же сущности
        for notification in existing_notifications:
            if related_id in notification.message:
                return None
    
    # Создаем новое уведомление
    return Notification.objects.create(
        user=user,
        notification_type=notification_type,
        message=message,
        sent_at=timezone.now()
    )

class LabResultListCreateView(generics.ListCreateAPIView):
    """Создание и получение списка результатов анализов"""
    serializer_class = LabResultSerializer
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['patient__first_name', 'patient__last_name', 'analysis_type', 'results']
    ordering_fields = ['created_at', 'updated_at', 'status']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Базовый запрос
        queryset = LabResult.objects.all()
        
        # Фильтры по параметрам запроса
        patient_id = self.request.query_params.get('patient_id')
        status = self.request.query_params.get('status')
        analysis_type = self.request.query_params.get('analysis_type')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if status:
            queryset = queryset.filter(status=status)
        if analysis_type:
            queryset = queryset.filter(analysis_type=analysis_type)
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)
        
        return queryset
    
    def perform_create(self, serializer):
        # Создаем результат анализа
        lab_result = serializer.save()
        
        # Создаем уведомление для пациента
        create_notification_if_not_exists(
            user=lab_result.patient,
            notification_type=NotificationType.LAB_RESULT,
            message=f"Для вас создан новый результат анализа: {lab_result.analysis_type}",
            related_entity='lab_result',
            related_id=str(lab_result.result_id)
        )

class LabResultDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление конкретного результата анализа"""
    queryset = LabResult.objects.all()
    serializer_class = LabResultSerializer
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    
    def perform_update(self, serializer):
        # Сохраняем текущий статус для проверки изменений
        old_status = serializer.instance.status
        
        # Сохраняем запись
        lab_result = serializer.save()
        
        # Если статус изменился на "READY", отправляем уведомления
        if old_status != lab_result.status and lab_result.status == LabResultStatus.READY:
            # Уведомление пациенту
            create_notification_if_not_exists(
                user=lab_result.patient,
                notification_type=NotificationType.LAB_RESULT,
                message=f"Ваш результат анализа '{lab_result.analysis_type}' готов",
                related_entity='lab_result',
                related_id=str(lab_result.result_id)
            )
            # Уведомление врачу, если есть appointment и doctor
            if lab_result.appointment and lab_result.appointment.doctor:
                create_notification_if_not_exists(
                    user=lab_result.appointment.doctor,
                    notification_type=NotificationType.LAB_RESULT,
                    message=f"Готов результат анализа пациента {lab_result.patient.get_full_name()} по направлению '{lab_result.analysis_type}'",
                    related_entity='lab_result',
                    related_id=str(lab_result.result_id)
                )

class MyLabResultsView(generics.ListAPIView):
    """Получение списка результатов анализов текущего пользователя"""
    serializer_class = LabResultSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['created_at', 'updated_at', 'status']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Если пользователь - пациент, показываем только его результаты
        if self.request.user.role == UserRole.PATIENT:
            queryset = LabResult.objects.filter(patient=self.request.user)
        else:
            # Для персонала показываем все результаты
            queryset = LabResult.objects.all()
        
        # Фильтр по статусу
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Фильтр по типу анализа
        analysis_type = self.request.query_params.get('analysis_type')
        if analysis_type:
            queryset = queryset.filter(analysis_type_id=analysis_type)
        
        # Фильтр по диапазону дат
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)
        
        return queryset

class PatientLabResultsView(generics.ListAPIView):
    """Получение списка результатов анализов конкретного пациента"""
    serializer_class = LabResultSerializer
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['analysis_type__name', 'results']
    ordering_fields = ['created_at', 'updated_at', 'status']
    ordering = ['-created_at']
    
    def get_queryset(self):
        patient_id = self.kwargs['patient_id']
        # Проверяем существование пациента
        get_object_or_404(User, user_id=patient_id, role=UserRole.PATIENT)
        
        # Возвращаем все результаты анализов пациента
        return LabResult.objects.filter(patient_id=patient_id)

class PatientFileListCreateView(generics.ListCreateAPIView):
    """Создание и получение списка файлов пациентов"""
    serializer_class = PatientFileSerializer
    permission_classes = [IsRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['patient__first_name', 'patient__last_name', 'description']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Базовый запрос
        queryset = PatientFile.objects.all()
        
        # Фильтры по параметрам запроса
        patient_id = self.request.query_params.get('patient_id')
        mime_type = self.request.query_params.get('mime_type')
        
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if mime_type:
            queryset = queryset.filter(mime_type=mime_type)
        
        return queryset

class PatientFileDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление конкретного файла пациента"""
    queryset = PatientFile.objects.all()
    serializer_class = PatientFileSerializer
    permission_classes = [IsRegistrarOrAdmin]

class MyFilesView(generics.ListAPIView):
    """Получение списка файлов текущего пользователя"""
    serializer_class = PatientFileSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['description']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Если пользователь - пациент, показываем только его файлы
        if self.request.user.role == UserRole.PATIENT:
            return PatientFile.objects.filter(patient=self.request.user)
        else:
            # Для персонала показываем все файлы
            return PatientFile.objects.all()

class PatientFilesView(generics.ListAPIView):
    """Получение списка файлов конкретного пациента"""
    serializer_class = PatientFileSerializer
    permission_classes = [IsRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['description']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        patient_id = self.kwargs['patient_id']
        # Проверяем существование пациента
        get_object_or_404(User, user_id=patient_id, role=UserRole.PATIENT)
        
        # Возвращаем все файлы пациента
        return PatientFile.objects.filter(patient_id=patient_id)

class NotificationListView(generics.ListAPIView):
    """Получение списка уведомлений текущего пользователя"""
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['message']
    ordering_fields = ['created_at', 'is_read']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Показываем только уведомления текущего пользователя
        queryset = Notification.objects.filter(user=self.request.user)
        
        # Фильтр по прочитанным/непрочитанным
        is_read = self.request.query_params.get('is_read')
        if is_read is not None:
            is_read = is_read.lower() == 'true'
            queryset = queryset.filter(is_read=is_read)
        
        # Фильтр по типу уведомления
        notification_type = self.request.query_params.get('notification_type')
        if notification_type:
            queryset = queryset.filter(notification_type=notification_type)
        
        return queryset

class NotificationDetailView(generics.RetrieveUpdateAPIView):
    """Получение и обновление конкретного уведомления"""
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsOwnerOrStaff]
    
    def perform_update(self, serializer):
        # Разрешаем обновлять только поле is_read
        serializer.save(is_read=serializer.validated_data.get('is_read', False))

class MarkNotificationsReadView(APIView):
    """Отметка всех уведомлений пользователя как прочитанных"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        # Получаем ids из запроса
        notification_ids = request.data.get('notification_ids', [])
        
        if notification_ids:
            # Если указаны конкретные ids, отмечаем только их
            Notification.objects.filter(
                user=request.user,
                notification_id__in=notification_ids
            ).update(is_read=True)
        else:
            # Если ids не указаны, отмечаем все непрочитанные
            Notification.objects.filter(
                user=request.user,
                is_read=False
            ).update(is_read=True)
        
        return Response({'detail': 'Уведомления отмечены как прочитанные'}, status=status.HTTP_200_OK)

class UnreadNotificationsCountView(APIView):
    """Получение количества непрочитанных уведомлений"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        # Считаем непрочитанные уведомления для текущего пользователя
        count = Notification.objects.filter(
            user=request.user,
            is_read=False
        ).count()
        
        return Response({'count': count}, status=status.HTTP_200_OK)

class LabTestTypeListView(generics.ListAPIView):
    queryset = LabTestType.objects.all()
    serializer_class = LabTestTypeSerializer
    permission_classes = []  # или [IsAuthenticated]

class LabResultPrintView(APIView):
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    def get(self, request, pk):
        lab_result = get_object_or_404(LabResult, pk=pk)
        # Здесь можно сгенерировать PDF или HTML (заглушка)
        content = f"<h1>Результат анализа: {lab_result.analysis_type.name}</h1>" \
                  f"<p>Пациент: {lab_result.patient.get_full_name()}</p>" \
                  f"<p>Дата: {lab_result.created_at.strftime('%d.%m.%Y %H:%M')}</p>" \
                  f"<p>Показатели: {lab_result.results_data}</p>" \
                  f"<p>Комментарий: {lab_result.comment}</p>"
        return HttpResponse(content, content_type='text/html')

class LabResultSendToDoctorView(APIView):
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    def post(self, request, pk):
        lab_result = get_object_or_404(LabResult, pk=pk)
        if lab_result.doctor:
            # Отправляем уведомление врачу
            create_notification_if_not_exists(
                user=lab_result.doctor,
                notification_type=NotificationType.LAB_RESULT,
                message=f"Вам отправлен результат анализа пациента {lab_result.patient.get_full_name()} по направлению '{lab_result.analysis_type.name}'",
                related_entity='lab_result',
                related_id=str(lab_result.result_id)
            )
            
            # Также отправляем уведомление пациенту
            create_notification_if_not_exists(
                user=lab_result.patient,
                notification_type=NotificationType.LAB_RESULT,
                message=f"Врачу {lab_result.doctor.get_full_name()} отправлен ваш результат анализа '{lab_result.analysis_type.name}'",
                related_entity='lab_result',
                related_id=str(lab_result.result_id)
            )
            
            return Response({'detail': 'Результат отправлен врачу и пациенту'}, status=200)
        return Response({'detail': 'У анализа не указан врач'}, status=400)

class LabResultSendToPatientView(APIView):
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    def post(self, request, pk):
        lab_result = get_object_or_404(LabResult, pk=pk)
        # Отправляем уведомление пациенту
        create_notification_if_not_exists(
            user=lab_result.patient,
            notification_type=NotificationType.LAB_RESULT,
            message=f"Вам отправлен результат анализа '{lab_result.analysis_type.name}'",
            related_entity='lab_result',
            related_id=str(lab_result.result_id)
        )
        
        # Если есть врач, также отправляем ему уведомление
        if lab_result.doctor:
            create_notification_if_not_exists(
                user=lab_result.doctor,
                notification_type=NotificationType.LAB_RESULT,
                message=f"Пациенту {lab_result.patient.get_full_name()} отправлен результат анализа '{lab_result.analysis_type.name}'",
                related_entity='lab_result',
                related_id=str(lab_result.result_id)
            )
            return Response({'detail': 'Результат отправлен пациенту и врачу'}, status=200)
            
        return Response({'detail': 'Результат отправлен пациенту'}, status=200)

class LabResultHistoryListView(generics.ListAPIView):
    serializer_class = LabResultHistorySerializer
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    def get_queryset(self):
        lab_result_id = self.kwargs['pk']
        return LabResultHistory.objects.filter(lab_result_id=lab_result_id).order_by('-changed_at')

class TestReferralListView(generics.ListAPIView):
    """Получение списка направлений на анализы для лаборантов"""
    serializer_class = TestReferralSerializer
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['test_type__name', 'entry__medical_record__patient__first_name', 'entry__medical_record__patient__last_name']
    ordering = ['-created_at']
    
    def get_queryset(self):
        # Получаем только неиспользованные направления (is_completed=False)
        queryset = TestReferral.objects.filter(is_completed=False)
        
        # Фильтрация по пациенту
        patient_id = self.request.query_params.get('patient_id')
        if patient_id:
            queryset = queryset.filter(entry__medical_record__patient_id=patient_id)
            
        # Фильтрация по типу анализа
        test_type = self.request.query_params.get('test_type')
        if test_type:
            queryset = queryset.filter(test_type_id=test_type)
            
        # Фильтрация по дате
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date:
            queryset = queryset.filter(created_at__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__date__lte=end_date)
            
        return queryset
    
    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        
        # Добавляем информацию о пациенте и враче к каждому направлению
        data = serializer.data
        for item in data:
            referral = TestReferral.objects.get(referral_id=item['referral_id'])
            entry = referral.entry
            medical_record = entry.medical_record
            patient = medical_record.patient
            
            # Добавляем информацию о пациенте
            item['patient'] = {
                'user_id': str(patient.user_id),
                'first_name': patient.first_name,
                'last_name': patient.last_name,
                'email': patient.email
            }
            
            # Добавляем информацию о враче, если есть
            doctor = None
            if entry.doctor:
                doctor = entry.doctor.user
            elif entry.appointment and entry.appointment.doctor:
                doctor = entry.appointment.doctor.user
                
            if doctor:
                item['doctor'] = {
                    'user_id': str(doctor.user_id),
                    'first_name': doctor.first_name,
                    'last_name': doctor.last_name,
                    'email': doctor.email
                }
            
        return Response(data)

class CreateLabResultFromReferralView(APIView):
    """Создание результата анализа на основе направления"""
    permission_classes = [IsLabStaffOrRegistrarOrAdmin]
    
    def post(self, request, referral_id):
        # Получаем направление
        referral = get_object_or_404(TestReferral, referral_id=referral_id)
        
        # Проверяем, что направление еще не использовано
        if referral.is_completed:
            return Response(
                {"detail": "Это направление уже использовано для создания результата анализа."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Получаем данные из запроса или используем данные из направления
        entry = referral.entry
        medical_record = entry.medical_record
        patient = medical_record.patient
        
        # Получаем врача из записи о медкарте или записи на прием
        doctor = None
        if entry.doctor:
            doctor = entry.doctor.user
        elif entry.appointment and entry.appointment.doctor:
            doctor = entry.appointment.doctor.user
        
        # Создаем результат анализа
        lab_result = LabResult.objects.create(
            patient=patient,
            doctor=doctor,
            staff=request.user,  # Текущий лаборант
            analysis_type=referral.test_type,
            status=LabResultStatus.PENDING,
            comment=request.data.get('comment', ''),
            results_data=request.data.get('results_data', {})
        )
        
        # Отмечаем направление как использованное
        referral.is_completed = True
        referral.save()
        
        # Создаем историю изменений
        LabResultHistory.objects.create(
            lab_result=lab_result,
            changed_by=request.user
        )
        
        # Создаем уведомление для пациента
        create_notification_if_not_exists(
            user=patient,
            notification_type=NotificationType.LAB_RESULT,
            message=f"Для вас создан новый результат анализа: {lab_result.analysis_type.name}",
            related_entity='lab_result',
            related_id=str(lab_result.result_id)
        )
        
        # Если есть врач, то создаем и для него уведомление
        if doctor:
            create_notification_if_not_exists(
                user=doctor,
                notification_type=NotificationType.LAB_RESULT,
                message=f"Создан результат анализа для пациента {patient.get_full_name()} по направлению '{lab_result.analysis_type.name}'",
                related_entity='lab_result',
                related_id=str(lab_result.result_id)
            )
        
        # Возвращаем данные созданного результата
        serializer = LabResultSerializer(lab_result)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class LabResultMarkViewedView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk):
        try:
            lab_result = get_object_or_404(LabResult, pk=pk, patient=request.user)
            if hasattr(lab_result, 'viewed'):
                lab_result.viewed = True
                lab_result.save(update_fields=['viewed'])
            return Response({'detail': 'Результат помечен как просмотренный'}, status=200)
        except Exception as e:
            return Response({'detail': str(e)}, status=400)

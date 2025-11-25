from django.shortcuts import render
import uuid
import secrets
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction
from rest_framework import generics, status, permissions, serializers, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import User, StaffProfile, UserToken, PushSubscription, UserRole, Department, Specialization, Doctor, UnregisteredPatient, RegistrarProfile, LabStaffProfile
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .serializers import (
    UserSerializer, 
    UserRegistrationSerializer, 
    UserUpdateSerializer,
    ChangePasswordSerializer,
    StaffProfileUpdateSerializer,
    PushSubscriptionSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    EmailVerificationSerializer,
    DepartmentSerializer,
    SpecializationSerializer,
    DoctorSerializer,
    DoctorBriefSerializer,
    UnregisteredPatientSerializer,
    AdminProfileSerializer,
    DoctorCreateSerializer,
    RegistrarProfileSerializer,
    RegistrarProfileCreateSerializer,
    RegistrarProfileUpdateSerializer,
    LabStaffProfileSerializer,
    LabStaffProfileCreateSerializer,
    LabStaffProfileUpdateSerializer
)
from .permissions import IsRegistrarOrAdmin, IsSelfOrRegistrarOrAdmin
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.core.mail import send_mail
from django.conf import settings
from appointments.models import MedicalRecord, TestReferral, MedicalRecordEntry
from appointments.serializers import TestReferralSerializer
from lab_results.models import LabResult
from lab_results.serializers import LabResultSerializer
import random

# Кастомный сериализатор для подробных сообщений об ошибках
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Проверяем существование пользователя по email
        email = attrs.get('email', '')
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {'email': ['Пользователь с таким адресом электронной почты не найден.']},
                code='user_not_found'
            )
        
        # Проверяем пароль отдельно
        if not user.check_password(attrs.get('password', '')):
            raise serializers.ValidationError(
                {'password': ['Неверный пароль.']},
                code='invalid_password'
            )
        
        # Проверяем, активирован ли пользователь
        if not user.is_active:
            raise serializers.ValidationError(
                {'non_field_errors': ['Учетная запись не активирована.']},
                code='account_inactive'
            )
            
        # Если все проверки пройдены, вызываем родительский метод для создания токенов
        return super().validate(attrs)

# Кастомный view для получения токенов
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class UnregisteredPatientSearchView(APIView):
    def get(self, request):
        last_name = request.GET.get('last_name')
        first_name = request.GET.get('first_name')
        patronymic = request.GET.get('patronymic')
        if not last_name or not first_name:
            return Response([], status=200)
        patients = UnregisteredPatient.objects.filter(
            last_name__iexact=last_name.strip(),
            first_name__iexact=first_name.strip()
        )
        if patronymic:
            patients = patients.filter(patronymic__iexact=patronymic.strip())
        serializer = UnregisteredPatientSerializer(patients, many=True)
        return Response(serializer.data)

class UserRegistrationView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    
    @transaction.atomic
    def perform_create(self, serializer):
        user = serializer.save(is_active=False, is_verified=False)
        code = str(random.randint(100000, 999999))
        expires = timezone.now() + timezone.timedelta(minutes=20)
        UserToken.objects.create(
            user=user,
            token=code,
            token_type='email_confirm',
            expires_at=expires
        )
        subject = 'Код подтверждения регистрации'
        message = f'Здравствуйте, {user.first_name}!\n\nВаш код подтверждения: {code}\n\nКод действует 20 минут.'
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )

class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user
    
    def get_serializer_class(self):
        if self.request.method == 'PUT' or self.request.method == 'PATCH':
            return UserUpdateSerializer
        return UserSerializer
    
    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        
        if not serializer.is_valid():
            # Подробное логирование ошибок валидации
            errors = serializer.errors
            print(f"[UserUpdate] Ошибка валидации данных пользователя {instance.user_id}: {errors}")
            print(f"[UserUpdate] Полученные данные: {request.data}")
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            self.perform_update(serializer)
            print(f"[UserUpdate] Успешное обновление пользователя {instance.user_id}")
            return Response(serializer.data)
        except Exception as e:
            print(f"[UserUpdate] Ошибка при обновлении пользователя {instance.user_id}: {str(e)}")
            return Response({"detail": f"Ошибка при обновлении профиля: {str(e)}"}, 
                          status=status.HTTP_400_BAD_REQUEST)

class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.validated_data['old_password']):
                return Response({'detail': 'Неверный текущий пароль'}, status=status.HTTP_400_BAD_REQUEST)
            
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({'detail': 'Пароль успешно изменен'}, status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            try:
                user = User.objects.get(email=email)
                # Помечаем все старые коды как использованные
                UserToken.objects.filter(
                    user=user,
                    token_type='password_reset',
                    used=False
                ).update(used=True)
                # Создаем 6-значный код для сброса пароля
                code = str(random.randint(100000, 999999))
                expires = timezone.now() + timezone.timedelta(minutes=20)
                UserToken.objects.create(
                    user=user,
                    token=code,
                    token_type='password_reset',
                    expires_at=expires
                )
                # Отправляем email с кодом для сброса пароля
                subject = 'Код для сброса пароля'
                message = f'Здравствуйте, {user.first_name}!\n\nВаш код для сброса пароля: {code}\n\nКод действует 20 минут.'
                send_mail(
                    subject,
                    message,
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                    fail_silently=False,
                )
                return Response({'detail': 'Код для сброса пароля отправлен на вашу электронную почту'}, 
                              status=status.HTTP_200_OK)
            except User.DoesNotExist:
                # Не сообщаем, что пользователя не существует для безопасности
                return Response({'detail': 'Код для сброса пароля отправлен на вашу электронную почту'}, 
                              status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        if serializer.is_valid():
            token_value = serializer.validated_data['token']
            try:
                token = UserToken.objects.get(
                    token=token_value, 
                    token_type='password_reset', 
                    used=False, 
                    expires_at__gt=timezone.now()
                )
                user = token.user
                user.set_password(serializer.validated_data['password'])
                user.save()
                
                # Отмечаем токен как использованный
                token.used = True
                token.save()
                
                return Response({'detail': 'Пароль успешно сброшен'}, status=status.HTTP_200_OK)
            except UserToken.DoesNotExist:
                return Response({'detail': 'Недействительный или истекший токен'}, 
                              status=status.HTTP_400_BAD_REQUEST)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class EmailVerificationView(APIView):
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        serializer = EmailVerificationSerializer(data=request.data)
        if serializer.is_valid():
            token_value = serializer.validated_data['token']
            try:
                token = UserToken.objects.get(
                    token=token_value, 
                    token_type='email_confirm', 
                    used=False, 
                    expires_at__gt=timezone.now()
                )
                user = token.user
                user.is_verified = True
                user.save()
                
                # Отмечаем токен как использованный
                token.used = True
                token.save()
                
                return Response({'detail': 'Email успешно подтвержден'}, status=status.HTTP_200_OK)
            except UserToken.DoesNotExist:
                return Response({'detail': 'Недействительный или истекший токен'}, 
                              status=status.HTTP_400_BAD_REQUEST)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class PushSubscriptionView(generics.CreateAPIView):
    serializer_class = PushSubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        # Проверяем, существует ли уже подписка с таким endpoint
        endpoint = request.data.get('endpoint')
        if endpoint:
            existing = PushSubscription.objects.filter(endpoint=endpoint).first()
            if existing:
                # Если подписка есть, но принадлежит другому пользователю, удаляем старую
                if existing.user != request.user:
                    existing.delete()
                else:
                    # Если подписка уже существует для этого пользователя, возвращаем ее
                    serializer = self.get_serializer(existing)
                    return Response(serializer.data, status=status.HTTP_200_OK)
        
        return super().create(request, *args, **kwargs)

class StaffUserListView(generics.ListCreateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'patronymic']
    
    def get_queryset(self):
        queryset = User.objects.all().order_by('last_name', 'first_name')
        
        # Фильтрация по роли пользователя, если указан параметр role
        role = self.request.query_params.get('role')
        if role and role in dict(UserRole.choices):
            queryset = queryset.filter(role=role)
            
        return queryset
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return UserRegistrationSerializer
        return UserSerializer

class StaffUserDetailView(generics.RetrieveUpdateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsRegistrarOrAdmin]
    lookup_field = 'user_id'
    
    @transaction.atomic
    def perform_update(self, serializer):
        user = serializer.save()
        # Если обновили роль на staffrole, создаем профиль
        if user.role in [UserRole.DOCTOR, UserRole.REGISTRAR, UserRole.LAB_STAFF]:
            StaffProfile.objects.get_or_create(user=user)

class PatientDetailView(generics.RetrieveAPIView):
    """Получение детальной информации о пациенте для докторов и персонала"""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'user_id'
    
    def get_queryset(self):
        # Проверяем, что пользователь имеет доступ к данным пациентов
        if self.request.user.role in [UserRole.DOCTOR, UserRole.REGISTRAR] or self.request.user.is_staff:
            return User.objects.filter(role=UserRole.PATIENT)
        return User.objects.none()

class PatientListView(generics.ListAPIView):
    """Получение списка всех пациентов для персонала и врачей"""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]  # доступ для любого авторизованного пользователя
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'patronymic']

    def get_queryset(self):
        return User.objects.filter(role=UserRole.PATIENT).order_by('last_name', 'first_name')
        
    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            data = serializer.data
            
            # Добавляем информацию о медкартах
            from appointments.models import MedicalRecord
            patient_ids = [patient['user_id'] for patient in data]
            medical_records = MedicalRecord.objects.filter(patient__user_id__in=patient_ids)
            
            # Создаем словарь медкарт по patient_id
            med_records_dict = {}
            for record in medical_records:
                med_records_dict[str(record.patient.user_id)] = {
                    'record_id': str(record.record_id),
                    'created_at': record.created_at
                }
            
            # Добавляем информацию о медкарте в каждого пациента
            for patient in data:
                patient_id = patient['user_id']
                if patient_id in med_records_dict:
                    patient['medical_record'] = med_records_dict[patient_id]
                else:
                    patient['medical_record'] = None
            
            return self.get_paginated_response(data)
            
        serializer = self.get_serializer(queryset, many=True)
        data = serializer.data
        
        # Добавляем информацию о медкартах
        from appointments.models import MedicalRecord
        patient_ids = [patient['user_id'] for patient in data]
        medical_records = MedicalRecord.objects.filter(patient__user_id__in=patient_ids)
        
        # Создаем словарь медкарт по patient_id
        med_records_dict = {}
        for record in medical_records:
            med_records_dict[str(record.patient.user_id)] = {
                'record_id': str(record.record_id),
                'created_at': record.created_at
            }
        
        # Добавляем информацию о медкарте в каждого пациента
        for patient in data:
            patient_id = patient['user_id']
            if patient_id in med_records_dict:
                patient['medical_record'] = med_records_dict[patient_id]
            else:
                patient['medical_record'] = None
        
        return Response(data)

@api_view(['POST'])
@permission_classes([AllowAny])
def check_email_exists(request):
    email = request.data.get('email')
    if not email:
        return Response({'detail': 'Email обязателен'}, status=400)
    exists = User.objects.filter(email=email).exists()
    return Response({'exists': exists})

@api_view(['POST'])
@permission_classes([AllowAny])
def check_password(request):
    email = request.data.get('email')
    password = request.data.get('password')
    if not email or not password:
        return Response({'detail': 'Email и пароль обязательны'}, status=400)
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'Пользователь не найден'}, status=404)
    if not user.check_password(password):
        return Response({'valid': False})
    return Response({'valid': True})

class DepartmentListView(generics.ListAPIView):
    """Получение списка всех активных отделений"""
    queryset = Department.objects.filter(is_active=True)
    serializer_class = DepartmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'description']

class SpecializationListView(generics.ListAPIView):
    """Получение списка всех активных специализаций"""
    queryset = Specialization.objects.filter(is_active=True)
    serializer_class = SpecializationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'description']

class SpecializationsByDepartmentView(generics.ListAPIView):
    """Получение списка специализаций по отделению"""
    serializer_class = SpecializationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        department_id = self.kwargs.get('department_id')
        return Specialization.objects.filter(
            is_active=True,
            department_id=department_id
        )

class DoctorListView(generics.ListCreateAPIView):
    """
    GET  — возвращает список врачей:
           • краткая форма (DoctorBriefSerializer) по умолчанию
           • полная форма (DoctorSerializer) при ?detailed=true
    POST — создаёт нового врача через DoctorCreateSerializer
    """
    queryset = Doctor.objects.filter(is_active=True)
    filter_backends = [filters.SearchFilter]
    search_fields = [
        'user__first_name',
        'user__last_name',
        'user__patronymic',
        'specialization__name',
        'department__name'
    ]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return DoctorCreateSerializer
        if self.request.query_params.get('detailed', '').lower() == 'true':
            return DoctorSerializer
        return DoctorBriefSerializer

class DoctorDetailView(generics.RetrieveUpdateAPIView):
    """Получение детальной информации о враче"""
    queryset = Doctor.objects.filter(is_active=True)
    serializer_class = DoctorSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'doctor_id'

class DoctorsByDepartmentView(generics.ListAPIView):
    """Получение списка врачей по отделению"""
    serializer_class = DoctorBriefSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        department_id = self.kwargs.get('department_id')
        return Doctor.objects.filter(
            is_active=True,
            department_id=department_id
        )
    
    def get_serializer_class(self):
        if self.request.query_params.get('detailed', '').lower() == 'true':
            return DoctorSerializer
        return DoctorBriefSerializer

class DoctorsBySpecializationView(generics.ListAPIView):
    """Получение списка врачей по специализации"""
    serializer_class = DoctorBriefSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        specialization_id = self.kwargs.get('specialization_id')
        return Doctor.objects.filter(
            is_active=True,
            specialization_id=specialization_id
        )
    
    def get_serializer_class(self):
        if self.request.query_params.get('detailed', '').lower() == 'true':
            return DoctorSerializer
        return DoctorBriefSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def resend_confirmation_email(request):
    email = request.data.get('email')
    if not email:
        return Response({'detail': 'Email обязателен'}, status=400)
    try:
        user = User.objects.get(email=email)
        if user.is_verified:
            return Response({'detail': 'Email уже подтвержден'}, status=400)
        # Ищем неиспользованный токен
        token_obj = UserToken.objects.filter(user=user, token_type='email_confirm', used=False, expires_at__gt=timezone.now()).order_by('-created_at').first()
        if not token_obj:
            # Если токена нет или он истёк, создаём новый
            import secrets
            token = secrets.token_urlsafe(32)
            expires = timezone.now() + timezone.timedelta(days=1)
            token_obj = UserToken.objects.create(
                user=user,
                token=token,
                token_type='email_confirm',
                expires_at=expires
            )
        token = token_obj.token
        verification_url = f"{settings.FRONTEND_URL}/verify-email/{token}"
        subject = 'Подтверждение регистрации'
        message = f'''
Здравствуйте, {user.first_name}!

Благодарим Вас за регистрацию в нашей клинике.
Для подтверждения вашего email и активации аккаунта, пожалуйста, перейдите по ссылке:
{verification_url}

Ссылка действительна в течение 24 часов.

С уважением,
Команда клиники
'''
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        return Response({'detail': 'Письмо для подтверждения отправлено повторно'}, status=200)
    except User.DoesNotExist:
        return Response({'detail': 'Пользователь с таким email не найден'}, status=404)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_patients(request):
    user = request.user
    # Проверяем, что пользователь - врач
    if not hasattr(user, 'doctor'):
        return Response({'detail': 'Только для врачей'}, status=403)
    from appointments.models import Appointment, AppointmentStatus
    # Получаем id пациентов, у которых есть хотя бы один приём со статусом 'attended' к этому врачу
    patient_ids = Appointment.objects.filter(
        doctor__user=user,
        status=AppointmentStatus.ATTENDED
    ).values_list('patient_id', flat=True).distinct()
    from accounts.models import User
    patients = User.objects.filter(user_id__in=patient_ids)
    from .serializers import UserSerializer
    serializer = UserSerializer(patients, many=True)
    return Response({'results': serializer.data})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def patient_medical_history(request, user_id):
    """Получает детальную историю болезни пациента с информацией о врачах"""
    # Проверяем права доступа
    if not (request.user.role in [UserRole.DOCTOR, UserRole.REGISTRAR] or request.user.is_staff):
        return Response({'detail': 'Недостаточно прав для просмотра медицинской истории'}, status=403)
        
    try:
        # Проверяем существование пациента
        patient = User.objects.get(user_id=user_id, role=UserRole.PATIENT)
    except User.DoesNotExist:
        return Response({'detail': 'Пациент не найден'}, status=404)
        
    # Импортируем необходимые модели
    from appointments.models import MedicalRecord, MedicalRecordEntry, Appointment
    from .serializers import UserSerializer
    
    patient_data = UserSerializer(patient).data
    
    try:
        # Получаем медицинскую карту пациента
        medical_record = MedicalRecord.objects.get(patient=patient)
        
        # Получаем все записи из медкарты
        entries = medical_record.entries.prefetch_related(
            'diagnoses',
            'prescriptions',
            'recommendations',
            'doctor__user',
            'appointment__doctor__user'
        ).all()
        
        # Подготавливаем данные для ответа
        entries_data = []
        for entry in entries:
            doctor_name = None
            doctor_specialty = None
            # Получаем имя доктора и специальность из связанного приема
            if entry.appointment and entry.appointment.doctor:
                doctor = entry.appointment.doctor
                doctor_user = doctor.user
                doctor_name = f"{doctor_user.last_name} {doctor_user.first_name}" + (f" {doctor_user.patronymic}" if doctor_user.patronymic else "")
                doctor_specialty = doctor.specialization.name if getattr(doctor, 'specialization', None) else None
            # Или из поля doctor в записи
            elif entry.doctor and entry.doctor.user:
                doctor = entry.doctor
                doctor_user = doctor.user
                doctor_name = f"{doctor_user.last_name} {doctor_user.first_name}" + (f" {doctor_user.patronymic}" if doctor_user.patronymic else "")
                doctor_specialty = doctor.specialization.name if getattr(doctor, 'specialization', None) else None
            # Получаем направления на анализы для этой записи
            test_referrals_qs = entry.test_referrals.all()
            test_referrals_data = TestReferralSerializer(test_referrals_qs, many=True).data
            # Получаем связанные результаты анализов по appointment
            lab_results_data = []
            if entry.appointment:
                lab_results_qs = LabResult.objects.filter(appointment=entry.appointment)
                lab_results_data = LabResultSerializer(lab_results_qs, many=True, context={'request': request}).data
            entry_data = {
                'entry_id': str(entry.entry_id),
                'visit_date': entry.visit_date,
                'doctor_name': doctor_name,
                'doctor_specialty': doctor_specialty,
                'notes': entry.notes,
                'diagnoses': [{'id': str(d.diagnosis_id), 'text': d.text} for d in entry.diagnoses.all()],
                'prescriptions': [{'id': str(p.prescription_id), 'text': p.text} for p in entry.prescriptions.all()],
                'recommendations': [{'id': str(r.recommendation_id), 'text': r.text} for r in entry.recommendations.all()],
                'test_referrals': test_referrals_data,
                'lab_results': lab_results_data,
            }
            entries_data.append(entry_data)
        
        result = {
            'record_id': str(medical_record.record_id),
            'patient_id': str(patient.user_id),
            'patient_name': patient.get_full_name(),
            'patient_data': patient_data,
            'entries': entries_data
        }
        
        return Response(result)
        
    except MedicalRecord.DoesNotExist:
        return Response({
            'record_id': None,
            'patient_id': str(patient.user_id),
            'patient_name': patient.get_full_name(),
            'patient_data': patient_data,
            'entries': []
        })

class DepartmentDetailView(generics.RetrieveAPIView):
    queryset = Department.objects.filter(is_active=True)
    serializer_class = DepartmentSerializer
    lookup_field = 'department_id'

# Представления для работы с незарегистрированными пациентами
class UnregisteredPatientListCreateView(generics.ListCreateAPIView):
    """Получение списка и создание незарегистрированных пациентов"""
    serializer_class = UnregisteredPatientSerializer
    permission_classes = [IsRegistrarOrAdmin]
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'patronymic', 'phone']
    
    def get_queryset(self):
        queryset = UnregisteredPatient.objects.all().order_by('last_name', 'first_name')
        
        # Поиск по номеру телефона
        phone = self.request.query_params.get('phone')
        if phone:
            queryset = queryset.filter(phone__icontains=phone)
        
        return queryset

class UnregisteredPatientDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Получение, обновление и удаление незарегистрированного пациента"""
    queryset = UnregisteredPatient.objects.all()
    serializer_class = UnregisteredPatientSerializer
    permission_classes = [IsRegistrarOrAdmin]
    lookup_field = 'patient_id'
    
    def perform_destroy(self, instance):
        # Проверка, нет ли у пациента назначений
        if hasattr(instance, 'appointments') and instance.appointments.exists():
            raise serializers.ValidationError(
                "Нельзя удалить пациента с существующими записями на прием"
            )
        instance.delete()

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unregistered_patient_search(request):
    phone = request.query_params.get('phone')
    if not phone:
        return Response([])
    patients = UnregisteredPatient.objects.filter(phone__icontains=phone)
    serializer = UnregisteredPatientSerializer(patients, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([AllowAny])
def verify_registration_code(request):
    email = request.data.get('email')
    code = request.data.get('code')
    if not email or not code:
        return Response({'detail': 'Email и код обязательны'}, status=400)
    try:
     #   user = User.objects.get(email=email)
      #  token = UserToken.objects.filter(
       #     user=user,
        #    token=code,
         #   token_type='email_confirm',
          #  used=False,
           # expires_at__gt=timezone.now()
       # ).order_by('-created_at').first()
        #if not token:
         #   return Response({'detail': 'Неверный или просроченный код'}, status=400)
        user.is_active = True
        user.is_verified = True
        user.save()
      #  token.used = True
       # token.save()
        return Response({'detail': 'Email успешно подтвержден'}, status=200)
    except User.DoesNotExist:
        return Response({'detail': 'Пользователь не найден'}, status=404)

@api_view(['POST'])
@permission_classes([AllowAny])
def resend_registration_code(request):
    email = request.data.get('email')
    if not email:
        return Response({'detail': 'Email обязателен'}, status=400)
    try:
        user = User.objects.get(email=email)
        # Помечаем старые коды как использованные
        UserToken.objects.filter(
            user=user,
            token_type='email_confirm',
            used=False
        ).update(used=True)
        code = str(random.randint(100000, 999999))
        expires = timezone.now() + timezone.timedelta(minutes=20)
        UserToken.objects.create(
            user=user,
            token=code,
            token_type='email_confirm',
            expires_at=expires
        )
        subject = 'Код подтверждения регистрации'
        message = f'Ваш код подтверждения: {code}\n\nКод действует 20 минут.'
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        return Response({'detail': 'Код отправлен повторно'}, status=200)
    except User.DoesNotExist:
        return Response({'detail': 'Пользователь не найден'}, status=404)

@api_view(['POST'])
@permission_classes([AllowAny])
def verify_reset_code(request):
    """Проверяет код сброса пароля без выполнения самого сброса"""
    email = request.data.get('email')
    token = request.data.get('token')
    
    if not email or not token:
        return Response({'detail': 'Email и код подтверждения обязательны'}, 
                        status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = User.objects.get(email=email)
        token_obj = UserToken.objects.get(
            user=user,
            token=token,
            token_type='password_reset',
            used=False,
            expires_at__gt=timezone.now()
        )
        return Response({'detail': 'Код действителен'}, status=status.HTTP_200_OK)
    except (User.DoesNotExist, UserToken.DoesNotExist):
        return Response({'detail': 'Недействительный код'}, 
                        status=status.HTTP_400_BAD_REQUEST)

class RegistrarProfileListCreateView(generics.ListCreateAPIView):
    """
    GET  — возвращает список регистраторов
    POST — создаёт нового регистратора через RegistrarProfileCreateSerializer
    """
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        'user__first_name', 
        'user__last_name', 
        'user__patronymic', 
        'user__email',
        'user__phone',
        'experience_years',
        'education'
    ]

    def get_queryset(self):
        # Проверка доступа - только администраторы могут видеть всех регистраторов
        if self.request.user.role not in [UserRole.ADMIN, UserRole.REGISTRAR]:
            return RegistrarProfile.objects.none()
        
        return RegistrarProfile.objects.all().select_related('user')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return RegistrarProfileCreateSerializer
        return RegistrarProfileSerializer

class RegistrarProfileDetailView(generics.RetrieveUpdateAPIView):
    """Получение и обновление информации о регистраторе"""
    serializer_class = RegistrarProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'user__user_id'  # Используем ID пользователя для поиска

    def get_queryset(self):
        # Проверка доступа - только администраторы могут изменять информацию о регистраторах
        if self.request.user.role not in [UserRole.ADMIN, UserRole.REGISTRAR] and str(self.request.user.user_id) != self.kwargs.get('user__user_id'):
            return RegistrarProfile.objects.none()
        
        return RegistrarProfile.objects.all().select_related('user')
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return RegistrarProfileUpdateSerializer
        return RegistrarProfileSerializer

class LabStaffProfileListCreateView(generics.ListCreateAPIView):
    """
    GET  — возвращает список сотрудников лаборатории
    POST — создаёт нового сотрудника лаборатории через LabStaffProfileCreateSerializer
    """
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        'user__first_name', 
        'user__last_name', 
        'user__patronymic', 
        'user__email',
        'user__phone',
        'experience_years',
        'education'
    ]

    def get_queryset(self):
        # Проверка доступа - только администраторы и регистраторы могут видеть всех сотрудников лаборатории
        if self.request.user.role not in [UserRole.ADMIN, UserRole.REGISTRAR, UserRole.LAB_STAFF]:
            return LabStaffProfile.objects.none()
        
        return LabStaffProfile.objects.all().select_related('user')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return LabStaffProfileCreateSerializer
        return LabStaffProfileSerializer

class LabStaffProfileDetailView(generics.RetrieveUpdateAPIView):
    """Получение и обновление информации о сотруднике лаборатории"""
    serializer_class = LabStaffProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'user__user_id'  # Используем ID пользователя для поиска

    def get_queryset(self):
        # Проверка доступа - только администраторы могут изменять информацию о сотрудниках лаборатории
        if self.request.user.role not in [UserRole.ADMIN, UserRole.REGISTRAR] and str(self.request.user.user_id) != self.kwargs.get('user__user_id'):
            return LabStaffProfile.objects.none()
        
        return LabStaffProfile.objects.all().select_related('user')
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return LabStaffProfileUpdateSerializer
        return LabStaffProfileSerializer

class AdminProfileView(APIView):
    """Представление для работы с профилем администратора"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        """Получение данных о профиле администратора"""
        user = request.user
        
        print(f"[AdminProfileView] User: {user.email}, Role: {user.role}")
        print(f"[AdminProfileView] Headers: {request.headers}")
        
        # Проверяем, что пользователь - администратор
        if user.role != UserRole.ADMIN:
            print(f"[AdminProfileView] Доступ запрещен. Роль пользователя: {user.role}, требуется: {UserRole.ADMIN}")
            return Response(
                {"detail": "Доступно только для администраторов"},
                status=status.HTTP_403_FORBIDDEN
            )
            
        serializer = AdminProfileSerializer(user)
        return Response(serializer.data)
    
    def put(self, request):
        """Обновление профиля администратора"""
        user = request.user
        
        # Проверяем, что пользователь - администратор
        if user.role != UserRole.ADMIN:
            return Response(
                {"detail": "Доступно только для администраторов"},
                status=status.HTTP_403_FORBIDDEN
            )
            
        serializer = AdminProfileSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def check_admin_first_login(request):
    """Проверка, является ли текущий вход администратора первым"""
    user = request.user
    
    print(f"[check_admin_first_login] User: {user.email}, Role: {user.role}")
    print(f"[check_admin_first_login] Headers: {request.headers}")
    
    # Проверяем, что пользователь - администратор
    if user.role != UserRole.ADMIN:
        print(f"[check_admin_first_login] Доступ запрещен. Роль пользователя: {user.role}, требуется: {UserRole.ADMIN}")
        return Response(
            {"detail": "Доступно только для администраторов"},
            status=status.HTTP_403_FORBIDDEN
        )
        
    return Response({
        "is_first_login": user.is_first_login,
        "user_id": user.user_id,
        "email": user.email
    })

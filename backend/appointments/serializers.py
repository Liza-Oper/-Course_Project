from rest_framework import serializers
from django.utils import timezone
from accounts.models import User, Doctor, UnregisteredPatient
from accounts.serializers import UserSerializer, UnregisteredPatientSerializer
from .models import Appointment, Blackout, AppointmentStatus, BlackoutType, Notification, AppointmentNotificationType, AppointmentType, DoctorWorkTime, MedicalRecord, MedicalRecordEntry, Diagnosis, Prescription, Recommendation, TestReferral, Break, UrgentAppointment, AppointmentSource
import datetime

class DoctorUserSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.user_id', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    
    class Meta:
        model = Doctor
        fields = ['user_id', 'first_name', 'last_name', 'email']

class DoctorWorkTimeSerializer(serializers.ModelSerializer):
    doctor = DoctorUserSerializer(source='doctor.user', read_only=True)
    doctor_id = serializers.UUIDField(write_only=True)
    day_name = serializers.CharField(source='get_day_name', read_only=True)
    
    class Meta:
        model = DoctorWorkTime
        fields = ['work_time_id', 'doctor', 'doctor_id', 'day_of_week', 'day_name', 
                 'start_time', 'end_time', 'created_at', 'updated_at']
        read_only_fields = ['work_time_id', 'created_at', 'updated_at', 'day_name']
    
    def validate(self, data):
        # Проверяем, что время окончания позже времени начала
        if data.get('start_time') and data.get('end_time') and data['end_time'] <= data['start_time']:
            raise serializers.ValidationError("Время окончания должно быть позже времени начала")
        
        # Проверяем день недели
        if 'day_of_week' in data and (data['day_of_week'] < 0 or data['day_of_week'] > 6):
            raise serializers.ValidationError("День недели должен быть числом от 0 до 6")
        
        return data

    def create(self, validated_data):
        # doctor_id - это Doctor.doctor_id
        doctor_id = validated_data.pop('doctor_id')
        doctor = Doctor.objects.get(doctor_id=doctor_id)
        validated_data['doctor'] = doctor
        return super().create(validated_data)

class DoctorWithSpecialtySerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.user_id', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    patronymic = serializers.CharField(source='user.patronymic', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    specialization = serializers.CharField(source='specialization_id.name', read_only=True)

    class Meta:
        model = Doctor
        fields = ['user_id', 'first_name', 'last_name', 'patronymic', 'email', 'specialization']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if data.get('specialization') is None:
            data['specialization'] = 'Нет специализации'
        return data

class AppointmentSerializer(serializers.ModelSerializer):
    patient_details = UserSerializer(source='patient', read_only=True)
    unregistered_patient_details = UnregisteredPatientSerializer(source='unregistered_patient', read_only=True)
    doctor_details = DoctorWithSpecialtySerializer(source='doctor', read_only=True)
    registrar_details = UserSerializer(source='registrar', read_only=True)
    appointment_type_details = serializers.SerializerMethodField()
    doctor_work_time_details = DoctorWorkTimeSerializer(source='doctor_work_time', read_only=True)
    
    patient_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    unregistered_patient_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    doctor_id = serializers.UUIDField(write_only=True)
    doctor_work_time_id = serializers.IntegerField(write_only=True, required=False)

    # Новые поля для фронта
    patient_name = serializers.SerializerMethodField()
    appointment_type_name = serializers.SerializerMethodField()
    patient_first_name = serializers.SerializerMethodField()
    patient_last_name = serializers.SerializerMethodField()
    is_registered = serializers.SerializerMethodField()
    patient_birth_date = serializers.SerializerMethodField()
    patient_gender = serializers.SerializerMethodField()
    doctor_department_name = serializers.SerializerMethodField()
    patient_phone = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'appointment_id', 'patient', 'unregistered_patient', 'doctor', 'registrar', 
            'patient_id', 'unregistered_patient_id', 'doctor_id', 'doctor_work_time', 'doctor_work_time_id',
            'appointment_time', 'status', 'appointment_source',
            'reason', 'comment', 'appointment_type',
            'patient_details', 'unregistered_patient_details', 'doctor_details', 'registrar_details',
            'doctor_work_time_details', 'appointment_type_details', 'created_at', 'updated_at',
            # Новые поля:
            'patient_name', 'appointment_type_name',
            'patient_first_name', 'patient_last_name', 'is_registered',
            'patient_birth_date',
            'patient_gender',
            'doctor_department_name',
            'patient_phone',
        ]
        read_only_fields = ['appointment_id', 'created_at', 'updated_at']
    
    def get_appointment_type_details(self, obj):
        if obj.appointment_type:
            return {
                'id': obj.appointment_type.id,
                'name': obj.appointment_type.name,
                'description': obj.appointment_type.description,
                'duration_minutes': obj.appointment_type.duration_minutes,
                'color': obj.appointment_type.color
            }
        return None

    def get_patient_name(self, obj):
        if obj.patient:
            return f"{obj.patient.last_name} {obj.patient.first_name}".strip()
        elif obj.unregistered_patient:
            return f"{obj.unregistered_patient.last_name} {obj.unregistered_patient.first_name}".strip()
        return None

    def get_appointment_type_name(self, obj):
        if obj.appointment_type:
            return obj.appointment_type.name
        return None

    def get_patient_first_name(self, obj):
        if obj.patient:
            return obj.patient.first_name
        elif obj.unregistered_patient:
            return obj.unregistered_patient.first_name
        return None

    def get_patient_last_name(self, obj):
        if obj.patient:
            return obj.patient.last_name
        elif obj.unregistered_patient:
            return obj.unregistered_patient.last_name
        return None
        
    def get_is_registered(self, obj):
        return obj.patient is not None
    
    def get_patient_birth_date(self, obj):
        if obj.patient:
            return obj.patient.birth_date
        elif obj.unregistered_patient:
            return obj.unregistered_patient.birth_date
        return None
    
    def get_patient_gender(self, obj):
        if obj.patient:
            return obj.patient.gender
        elif obj.unregistered_patient:
            return obj.unregistered_patient.gender
        return None

    def get_doctor_department_name(self, obj):
        if obj.doctor and obj.doctor.department_id:
            return obj.doctor.department_id.name
        return None
    
    def get_patient_phone(self, obj):
        if obj.patient:
            return obj.patient.phone
        elif obj.unregistered_patient:
            return obj.unregistered_patient.phone
        return None
    
    def validate(self, data):
        # Проверяем, что время приема не в прошлом
        if data.get('appointment_time'):
            now = datetime.datetime.now()
            appointment_time = data['appointment_time']

            # Приводим оба к наивному виду (без tzinfo)
            if appointment_time.tzinfo is not None:
                appointment_time = appointment_time.replace(tzinfo=None)
            if now.tzinfo is not None:
                now = now.replace(tzinfo=None)

            if appointment_time < now:
                raise serializers.ValidationError("Время приема не может быть в прошлом")
        
        # Проверяем, что указан либо patient_id, либо unregistered_patient_id, но не оба
        patient_id = data.get('patient_id')
        unregistered_patient_id = data.get('unregistered_patient_id')
        
        if patient_id and unregistered_patient_id:
            raise serializers.ValidationError("Нельзя указать одновременно зарегистрированного и незарегистрированного пациента")
        
        if not patient_id and not unregistered_patient_id:
            raise serializers.ValidationError("Необходимо указать пациента")
        
        # Проверяем, что время приема соответствует графику работы врача
        if data.get('appointment_time') and data.get('doctor_work_time'):
            work_time = data['doctor_work_time']
            appointment_time = data['appointment_time']
            
            # Проверяем день недели
            if appointment_time.weekday() != work_time.day_of_week:
                raise serializers.ValidationError("День приема должен соответствовать дню графика работы врача")
            
            # Проверяем время
            appointment_time_only = appointment_time.time()
            if (appointment_time_only < work_time.start_time or 
                appointment_time_only >= work_time.end_time):
                raise serializers.ValidationError(
                    "Время приема должно быть в пределах рабочего времени врача"
                )
        
        # Проверяем, что пациент и врач не заняты в это время
        if data.get('appointment_time') and data.get('doctor_id'):
            appointment_time = data['appointment_time']
            doctor_id = data['doctor_id']
            
            # Если есть зарегистрированный пациент, проверяем его занятость
            if patient_id:
                if Appointment.objects.filter(
                    patient_id=patient_id, 
                    appointment_time=appointment_time,
                    status=AppointmentStatus.SCHEDULED
                ).exists():
                    raise serializers.ValidationError("У пациента уже есть запись на это время")
                    
            # Если есть незарегистрированный пациент, проверяем его занятость
            if unregistered_patient_id:
                if Appointment.objects.filter(
                    unregistered_patient_id=unregistered_patient_id, 
                    appointment_time=appointment_time,
                    status=AppointmentStatus.SCHEDULED
                ).exists():
                    raise serializers.ValidationError("У пациента уже есть запись на это время")
            
            # Проверяем, есть ли уже запись с этим врачом в это время
            try:
                doctor = Doctor.objects.get(doctor_id=doctor_id)
                if Appointment.objects.filter(
                    doctor=doctor, 
                    appointment_time=appointment_time,
                    status=AppointmentStatus.SCHEDULED
                ).exists():
                    raise serializers.ValidationError("У врача уже есть запись на это время")
            except Doctor.DoesNotExist:
                raise serializers.ValidationError(f"Врач с ID {doctor_id} не найден")
        
        return data
    
    def create(self, validated_data):
        # Если запись создается через регистратуру, добавляем регистратора
        request = self.context.get('request')
        if request and request.user.role == 'registrar':
            validated_data['registrar'] = request.user
            
        # Определяем источник записи
        if 'appointment_source' not in validated_data:
            # Если создает регистратор и есть незарегистрированный пациент, считаем, что это офлайн-запись
            if request and request.user.role == 'registrar' and validated_data.get('unregistered_patient_id'):
                validated_data['appointment_source'] = AppointmentSource.OFFLINE
            else:
                validated_data['appointment_source'] = AppointmentSource.ONLINE
                
        # doctor_id теперь это Doctor.doctor_id
        doctor_id = validated_data.pop('doctor_id')
        doctor = Doctor.objects.get(doctor_id=doctor_id)
        validated_data['doctor'] = doctor
        return super().create(validated_data)

class BlackoutSerializer(serializers.ModelSerializer):
    doctor = DoctorUserSerializer(source='doctor.user', read_only=True)
    doctor_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    
    class Meta:
        model = Blackout
        fields = ['blackout_id', 'doctor', 'doctor_id', 'date', 'blackout_type', 
                  'description', 'created_at']
        read_only_fields = ['blackout_id', 'created_at']
    
    def validate(self, data):
        # Проверяем, что дата не в прошлом
        if data.get('date') and data['date'] < timezone.now().date():
            raise serializers.ValidationError("Дата не может быть в прошлом")
        
        # Проверяем, есть ли уже запись на эту дату для этого доктора
        if data.get('date') and data.get('doctor_id'):
            if Blackout.objects.filter(
                doctor_id=data['doctor_id'], 
                date=data['date']
            ).exists():
                raise serializers.ValidationError(
                    "Для этого врача уже существует запись на эту дату"
                )
        
        # Проверяем, есть ли общая запись на эту дату (если doctor_id=None)
        if data.get('date') and 'doctor_id' in data and data['doctor_id'] is None:
            if Blackout.objects.filter(
                doctor_id__isnull=True, 
                date=data['date']
            ).exists():
                raise serializers.ValidationError(
                    "Общий нерабочий день на эту дату уже существует"
                )
        
        return data

    def create(self, validated_data):
        if 'doctor_id' in validated_data and validated_data['doctor_id'] is not None:
            doctor_id = validated_data.pop('doctor_id')
            doctor = Doctor.objects.get(doctor_id=doctor_id)
            validated_data['doctor'] = doctor
        return super().create(validated_data)

class AvailableSlotSerializer(serializers.Serializer):
    time = serializers.CharField()
    is_available = serializers.BooleanField()
    available = serializers.SerializerMethodField()
    id = serializers.SerializerMethodField()
    
    def get_available(self, obj):
        return obj['is_available']
        
    def get_id(self, obj):
        # Создаем уникальный id для каждого слота на основе времени
        time_str = obj['time']
        # Безопасное преобразование, если time не является строкой
        if not isinstance(time_str, str):
            try:
                time_str = time_str.strftime('%H:%M:%S')
            except:
                time_str = str(time_str)
        return f"slot-{time_str.replace(':', '-')}"

class NotificationSerializer(serializers.ModelSerializer):
    notification_type_display = serializers.CharField(source='get_notification_type_display', read_only=True)
    class Meta:
        model = Notification
        fields = ['notification_id', 'user', 'notification_type', 'notification_type_display', 'message', 'is_read', 'created_at']
        read_only_fields = ['notification_id', 'created_at', 'notification_type_display']

class AppointmentTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentType
        fields = ['id', 'name', 'description', 'duration_minutes', 'color', 'is_active']
        read_only_fields = ['id']

class DiagnosisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Diagnosis
        fields = ['diagnosis_id', 'text', 'created_at']
        read_only_fields = ['diagnosis_id', 'created_at']

class PrescriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Prescription
        fields = ['prescription_id', 'text', 'created_at']
        read_only_fields = ['prescription_id', 'created_at']

class RecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Recommendation
        fields = ['recommendation_id', 'text', 'created_at']
        read_only_fields = ['recommendation_id', 'created_at']

class TestReferralSerializer(serializers.ModelSerializer):
    test_type_name = serializers.CharField(source='test_type.name', read_only=True)
    
    class Meta:
        model = TestReferral
        fields = ['referral_id', 'test_type', 'test_type_name', 'comment', 'is_completed', 'created_at']
        read_only_fields = ['referral_id', 'created_at']

class MedicalRecordEntrySerializer(serializers.ModelSerializer):
    diagnoses = DiagnosisSerializer(many=True, read_only=True)
    prescriptions = PrescriptionSerializer(many=True, read_only=True)
    recommendations = RecommendationSerializer(many=True, read_only=True)
    test_referrals = TestReferralSerializer(many=True, read_only=True)
    doctor = DoctorUserSerializer(read_only=True)
    appointment = serializers.PrimaryKeyRelatedField(
        queryset=Appointment.objects.all(),
        required=False,
        allow_null=True
    )

    class Meta:
        model = MedicalRecordEntry
        fields = [
            'entry_id', 'appointment', 'doctor', 'visit_date', 'notes',
            'diagnoses', 'prescriptions', 'recommendations', 'test_referrals',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['entry_id', 'created_at', 'updated_at', 'diagnoses', 'prescriptions', 'recommendations', 'test_referrals']

class MedicalRecordSerializer(serializers.ModelSerializer):
    entries = MedicalRecordEntrySerializer(many=True, read_only=True)
    patient = UserSerializer(read_only=True)

    class Meta:
        model = MedicalRecord
        fields = ['record_id', 'patient', 'entries', 'created_at', 'updated_at']
        read_only_fields = ['record_id', 'created_at', 'updated_at', 'entries']

class BreakSerializer(serializers.ModelSerializer):
    doctor_id = serializers.UUIDField(write_only=True)
    class Meta:
        model = Break
        fields = ['break_id', 'doctor_id', 'day_of_week', 'start_time', 'end_time', 'description', 'created_at']
        read_only_fields = ['break_id', 'created_at']

class UrgentAppointmentSerializer(serializers.ModelSerializer):
    doctor_id = serializers.UUIDField(write_only=True)
    class Meta:
        model = UrgentAppointment
        fields = ['urgent_id', 'doctor_id', 'date', 'time', 'description', 'created_at']
        read_only_fields = ['urgent_id', 'created_at'] 
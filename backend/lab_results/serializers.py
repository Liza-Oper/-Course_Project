from rest_framework import serializers
from accounts.serializers import UserSerializer
from appointments.serializers import AppointmentSerializer
from .models import LabResult, PatientFile, Notification, LabResultStatus, NotificationType, LabTestType, LabResultHistory

class LabTestTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = LabTestType
        fields = ['id', 'name', 'description']

class LabResultHistorySerializer(serializers.ModelSerializer):
    changed_by = UserSerializer(read_only=True)
    class Meta:
        model = LabResultHistory
        fields = ['id', 'lab_result', 'changed_by', 'changed_at', 'field', 'old_value', 'new_value', 'comment']
        read_only_fields = ['id', 'lab_result', 'changed_by', 'changed_at']

class LabResultSerializer(serializers.ModelSerializer):
    patient = UserSerializer(read_only=True)
    staff = UserSerializer(read_only=True)
    doctor = UserSerializer(read_only=True)
    appointment = AppointmentSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()
    analysis_type = LabTestTypeSerializer(read_only=True)
    analysis_type_id = serializers.PrimaryKeyRelatedField(
        queryset=LabTestType.objects.all(), source='analysis_type', write_only=True
    )
    patient_id = serializers.UUIDField(write_only=True)
    appointment_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    doctor_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    results_data = serializers.JSONField(required=False, allow_null=True)
    comment = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    history = LabResultHistorySerializer(many=True, read_only=True)
    
    class Meta:
        model = LabResult
        fields = [
            'result_id', 'patient', 'staff', 'doctor', 'appointment',
            'patient_id', 'doctor_id', 'appointment_id',
            'analysis_type', 'analysis_type_id',
            'results', 'results_data', 'comment', 'file', 'file_url', 'status',
            'created_at', 'updated_at', 'history'
        ]
        read_only_fields = ['result_id', 'staff', 'created_at', 'updated_at', 'history']
    
    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None
    
    def create(self, validated_data):
        request = self.context.get('request')
        # Извлекаем и подставляем связанные объекты
        patient_id = validated_data.pop('patient_id', None)
        appointment_id = validated_data.pop('appointment_id', None)
        doctor_id = validated_data.pop('doctor_id', None)
        if patient_id:
            from accounts.models import User
            validated_data['patient'] = User.objects.get(user_id=patient_id)
        if appointment_id:
            from appointments.models import Appointment
            validated_data['appointment'] = Appointment.objects.get(pk=appointment_id)
        if doctor_id:
            from accounts.models import User
            validated_data['doctor'] = User.objects.get(user_id=doctor_id)
        if request and request.user.is_authenticated:
            validated_data['staff'] = request.user
        instance = super().create(validated_data)
        # История создания
        user = request.user if request and request.user.is_authenticated else None
        for field in ['results', 'results_data', 'comment', 'status', 'file']:
            value = getattr(instance, field, None)
            if value:
                LabResultHistory.objects.create(
                    lab_result=instance,
                    changed_by=user,
                    field=field,
                    old_value=None,
                    new_value=str(value),
                    comment='Создание'
                )
        return instance
    
    def update(self, instance, validated_data):
        # Сохраняем историю изменений
        request = self.context.get('request')
        user = request.user if request and request.user.is_authenticated else None
        for field in ['results', 'results_data', 'comment', 'status', 'file']:
            old = getattr(instance, field, None)
            new = validated_data.get(field, old)
            if old != new:
                LabResultHistory.objects.create(
                    lab_result=instance,
                    changed_by=user,
                    field=field,
                    old_value=str(old),
                    new_value=str(new),
                    comment='Изменение'
                )
        return super().update(instance, validated_data)

class PatientFileSerializer(serializers.ModelSerializer):
    patient = UserSerializer(read_only=True)
    uploaded_by = UserSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()
    
    patient_id = serializers.UUIDField(write_only=True)
    
    class Meta:
        model = PatientFile
        fields = ['file_id', 'patient', 'uploaded_by', 'patient_id', 
                  'file', 'file_url', 'mime_type', 'description', 'created_at']
        read_only_fields = ['file_id', 'uploaded_by', 'created_at']
    
    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None
    
    def create(self, validated_data):
        # Устанавливаем пользователя, который загрузил файл
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['uploaded_by'] = request.user
        
        return super().create(validated_data)

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['notification_id', 'user', 'notification_type', 'message', 
                  'is_read', 'sent_at', 'created_at']
        read_only_fields = ['notification_id', 'user', 'notification_type', 
                           'message', 'sent_at', 'created_at'] 
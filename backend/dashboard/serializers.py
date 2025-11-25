from rest_framework import serializers
from .models import DashboardStatistics, ActionLog
from accounts.serializers import UserSerializer

class DashboardStatisticsSerializer(serializers.ModelSerializer):
    # Добавляем поле для расчета нагрузки в процентах
    workload_percent_today = serializers.SerializerMethodField()
    workload_percent_week = serializers.SerializerMethodField()
    workload_percent_month = serializers.SerializerMethodField()
    
    class Meta:
        model = DashboardStatistics
        fields = ['doctor_id', 'doctor_name', 'appointments_today', 
                  'appointments_week', 'appointments_month',
                  'workload_percent_today', 'workload_percent_week', 
                  'workload_percent_month']
    
    def get_workload_percent_today(self, obj):
        # Предполагаем, что в день врач может обслужить максимум 20 пациентов
        max_appointments_per_day = 20
        percentage = (obj.appointments_today / max_appointments_per_day) * 100
        # Ограничиваем максимальное значение до 100%
        return min(percentage, 100)
    
    def get_workload_percent_week(self, obj):
        # Предполагаем, что в неделю врач может обслужить максимум 100 пациентов
        max_appointments_per_week = 100
        percentage = (obj.appointments_week / max_appointments_per_week) * 100
        return min(percentage, 100)
    
    def get_workload_percent_month(self, obj):
        # Предполагаем, что в месяц врач может обслужить максимум 400 пациентов
        max_appointments_per_month = 400
        percentage = (obj.appointments_month / max_appointments_per_month) * 100
        return min(percentage, 100)

class ActionLogSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = ActionLog
        fields = ['log_id', 'user', 'action_type', 'description', 
                  'ip_address', 'user_agent', 'created_at'] 
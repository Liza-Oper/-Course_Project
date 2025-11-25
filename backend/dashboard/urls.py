from django.urls import path
from . import views

urlpatterns = [
    # Статистика дашборда
    path('statistics/', views.DashboardStatisticsView.as_view(), name='dashboard-statistics'),
    path('doctor-statistics/<uuid:doctor_id>/', views.DoctorStatisticsView.as_view(), name='doctor-statistics'),
    path('doctor-statistics/current/', views.CurrentDoctorStatisticsView.as_view(), name='current-doctor-statistics'),
    path('patient-statistics/', views.PatientStatisticsView.as_view(), name='patient-statistics'),
    
    # Общая статистика
    path('summary/', views.DashboardSummaryView.as_view(), name='dashboard-summary'),
    
    # Дополнительная статистика
    path('top-doctors/', views.TopDoctorsView.as_view(), name='top-doctors'),
    path('appointment-type-stats/', views.AppointmentTypeStatsView.as_view(), name='appointment-type-stats'),
    path('appointment-time-stats/', views.AppointmentTimeStatsView.as_view(), name='appointment-time-stats'),
    path('appointments-by-weekday/', views.AppointmentsByWeekdayView.as_view(), name='appointments-by-weekday'),
    
    # Логи действий
    path('action-logs/', views.ActionLogListView.as_view(), name='action-logs'),
    
    # Обновление материализованного представления
    path('refresh-statistics/', views.RefreshStatisticsView.as_view(), name='refresh-statistics'),
] 
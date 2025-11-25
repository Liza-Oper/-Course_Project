from django.urls import path, include
from . import views
from .views import (
    DoctorListView, AppointmentListCreateView, AppointmentDetailView, MyAppointmentsView,
    DoctorAppointmentsView, BlackoutListCreateView, BlackoutDetailView, AvailableSlotsView,
    NotificationListView, NotificationMarkReadView, NotificationMarkAllReadView, 
    AppointmentConfirmView, AppointmentCancelView, AppointmentTypeListView,
    DoctorWorkTimeListCreateView, DoctorWorkTimeDetailView, DoctorWorkTimeListByDoctorView,
    MedicalRecordView, MedicalRecordEntryListCreateView, MedicalRecordEntryDetailView,
    DiagnosisCreateView, PrescriptionCreateView, RecommendationCreateView, TestReferralCreateView,
    CompleteAppointmentView, MedicalRecordCreateView, BreakListCreateView, BreakDetailView,
    UrgentAppointmentListCreateView, UrgentAppointmentDetailView, CheckMissedAppointmentsView
)

urlpatterns = [
    # Графики работы
    path('work-times/', views.DoctorWorkTimeListCreateView.as_view(), name='work_time_list_create'),
    path('work-times/<int:work_time_id>/', views.DoctorWorkTimeDetailView.as_view(), name='work_time_detail'),
    path('doctors/<uuid:doctor_id>/work-times/', views.DoctorWorkTimeListByDoctorView.as_view(), name='doctor_work_times'),
    
    # Записи на прием
    path('appointments/', AppointmentListCreateView.as_view(), name='appointment-list-create'),
    path('appointments/<uuid:pk>/', AppointmentDetailView.as_view(), name='appointment-detail'),
    path('my-appointments/', MyAppointmentsView.as_view(), name='my-appointments'),
    path('doctor-appointments/', DoctorAppointmentsView.as_view(), name='doctor-appointments'),
    path('appointments/<uuid:pk>/confirm/', AppointmentConfirmView.as_view(), name='appointment-confirm'),
    path('appointments/<uuid:pk>/cancel/', AppointmentCancelView.as_view(), name='appointment-cancel'),
    path('appointments/<uuid:pk>/complete/', CompleteAppointmentView.as_view(), name='appointment-complete'),
    
    # Нерабочие дни
    path('blackouts/', views.BlackoutListCreateView.as_view(), name='blackout_list_create'),
    path('blackouts/<uuid:pk>/', views.BlackoutDetailView.as_view(), name='blackout_detail'),
    
    # Слоты времени
    path('available-slots/', AvailableSlotsView.as_view(), name='available-slots'),
    
    # Уведомления о записях
    path('notifications/', views.NotificationListView.as_view(), name='notification_list'),
    path('notifications/<int:pk>/mark-read/', views.NotificationMarkReadView.as_view(), name='notification_mark_read'),
    path('notifications/mark-all-read/', views.NotificationMarkAllReadView.as_view(), name='notification_mark_all_read'),
    
    # Типы приемов
    path('appointment-types/', views.AppointmentTypeListView.as_view(), name='appointment_type_list'),

    # Медицинская карта и связанные сущности
    path('medical-records/', MedicalRecordCreateView.as_view(), name='medical_record_create'),
    path('medical-records/<uuid:patient_id>/', views.MedicalRecordView.as_view(), name='medical_record_detail'),
    path('medical-records/<uuid:record_id>/entries/', views.MedicalRecordEntryListCreateView.as_view(), name='medical_record_entry_list_create'),
    path('medical-record-entries/<uuid:entry_id>/diagnoses/', views.DiagnosisCreateView.as_view(), name='diagnosis_create'),
    path('medical-record-entries/<uuid:entry_id>/prescriptions/', views.PrescriptionCreateView.as_view(), name='prescription_create'),
    path('medical-record-entries/<uuid:entry_id>/recommendations/', views.RecommendationCreateView.as_view(), name='recommendation_create'),
    path('medical-record-entries/<uuid:entry_id>/test-referrals/', views.TestReferralCreateView.as_view(), name='test_referral_create'),
    path('medical-record-entries/<uuid:entry_id>/', views.MedicalRecordEntryDetailView.as_view(), name='medical_record_entry_detail'),

    # Перерывы
    path('breaks/', views.BreakListCreateView.as_view(), name='break_list_create'),
    path('breaks/<uuid:break_id>/', views.BreakDetailView.as_view(), name='break_detail'),

    # Срочные приёмы
    path('urgent-appointments/', views.UrgentAppointmentListCreateView.as_view(), name='urgent_appointment_list_create'),
    path('urgent-appointments/<uuid:urgent_id>/', views.UrgentAppointmentDetailView.as_view(), name='urgent_appointment_detail'),

    # Новый URL для проверки неявок
    path('check-missed-appointments/', CheckMissedAppointmentsView.as_view(), name='check-missed-appointments'),
] 
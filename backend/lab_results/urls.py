from django.urls import path
from . import views
from .views import LabTestTypeListView, LabResultPrintView, LabResultSendToDoctorView, LabResultSendToPatientView, LabResultHistoryListView, LabResultMarkViewedView

urlpatterns = [
    # Результаты анализов
    path('lab-results/', views.LabResultListCreateView.as_view(), name='lab-result-list'),
    path('lab-results/<uuid:pk>/', views.LabResultDetailView.as_view(), name='lab-result-detail'),
    path('my-lab-results/', views.MyLabResultsView.as_view(), name='my-lab-results'),
    path('patient-lab-results/<uuid:patient_id>/', views.PatientLabResultsView.as_view(), name='patient-lab-results'),
    
    # Направления на анализы
    path('test-referrals/', views.TestReferralListView.as_view(), name='test-referral-list'),
    path('test-referrals/<uuid:referral_id>/create-result/', views.CreateLabResultFromReferralView.as_view(), name='create-result-from-referral'),
    
    # Файлы пациентов
    path('patient-files/', views.PatientFileListCreateView.as_view(), name='patient-file-list'),
    path('patient-files/<uuid:pk>/', views.PatientFileDetailView.as_view(), name='patient-file-detail'),
    path('my-files/', views.MyFilesView.as_view(), name='my-files'),
    path('patient-files/<uuid:patient_id>/files/', views.PatientFilesView.as_view(), name='patient-files'),
    
    # Уведомления
    path('notifications/', views.NotificationListView.as_view(), name='notification-list'),
    path('notifications/<uuid:pk>/', views.NotificationDetailView.as_view(), name='notification-detail'),
    path('notifications/mark-read/', views.MarkNotificationsReadView.as_view(), name='mark-notifications-read'),
    path('unread-notifications-count/', views.UnreadNotificationsCountView.as_view(), name='unread-notifications-count'),
    path('test-types/', LabTestTypeListView.as_view(), name='test-types'),
    path('lab-results/<uuid:pk>/print/', LabResultPrintView.as_view(), name='lab-result-print'),
    path('lab-results/<uuid:pk>/send-to-doctor/', LabResultSendToDoctorView.as_view(), name='lab-result-send-to-doctor'),
    path('lab-results/<uuid:pk>/send-to-patient/', LabResultSendToPatientView.as_view(), name='lab-result-send-to-patient'),
    path('lab-results/<uuid:pk>/history/', LabResultHistoryListView.as_view(), name='lab-result-history'),
    path('lab-results/<uuid:pk>/mark-viewed/', LabResultMarkViewedView.as_view(), name='lab-result-mark-viewed'),
] 
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # Аутентификация с кастомной проверкой
    path('token/', views.CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('check-email/', views.check_email_exists, name='check_email'),
    path('check-password/', views.check_password, name='check_password'),
    
    # Пользователи
    path('register/', views.UserRegistrationView.as_view(), name='register'),
    path('user/', views.UserDetailView.as_view(), name='user_detail'),
    path('user/password/', views.ChangePasswordView.as_view(), name='change_password'),
    path('me/', views.UserDetailView.as_view(), name='user-detail'),
    path('me/update/', views.UserDetailView.as_view(), name='user-update'),
    path('change-password/', views.ChangePasswordView.as_view(), name='change-password'),
    path('password-reset/request/', views.PasswordResetRequestView.as_view(), name='password-reset-request'),
    path('password-reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    path('email-verification/', views.EmailVerificationView.as_view(), name='email-verification'),
    path('resend-confirmation/', views.resend_confirmation_email, name='resend-confirmation'),
    
    # Проверка email и пароля
    path('check-email/', views.check_email_exists, name='check-email'),
    path('check-password/', views.check_password, name='check-password'),
    
    # Сброс пароля
    path('password-reset/', views.PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('verify-reset-code/', views.verify_reset_code, name='verify_reset_code'),
    
    # Push уведомления
    path('push-subscription/', views.PushSubscriptionView.as_view(), name='push_subscription'),
    
    # Push уведомления
    path('push-subscription/', views.PushSubscriptionView.as_view(), name='push_subscription'),
    
        # Административные маршруты (для регистраторов)
    path('staff-users/', views.StaffUserListView.as_view(), name='staff_user_list'),
    path('staff-users/<uuid:user_id>/', views.StaffUserDetailView.as_view(), name='staff_user_detail'),
    # Незарегистрированные пациенты
    path('unregistered-patients/', views.UnregisteredPatientListCreateView.as_view(), name='unregistered-patient-list'),
    path('unregistered-patients/search/', views.UnregisteredPatientSearchView.as_view(), name='unregistered-patient-search'),
    path('unregistered-patients/<uuid:patient_id>/', views.UnregisteredPatientDetailView.as_view(), name='unregistered-patient-detail'),
    
    # Список пациентов
    path('patients/', views.PatientListView.as_view(), name='patient_list'),
    path('patients/<uuid:user_id>/', views.PatientDetailView.as_view(), name='patient_detail'),
    path('patients/<uuid:user_id>/medical-history/', views.patient_medical_history, name='patient_medical_history'),
    
    # Отделения и врачи по отделам
    path('departments/', views.DepartmentListView.as_view(), name='department-list'),
    path('departments/<int:department_id>/', views.DepartmentDetailView.as_view(), name='department-detail'),
    path('departments/<int:department_id>/doctors/', views.DoctorsByDepartmentView.as_view(), name='doctors_by_department'),
    
    # Специализации
    path('specializations/', views.SpecializationListView.as_view(), name='specialization_list'),
    path('departments/<int:department_id>/specializations/', views.SpecializationsByDepartmentView.as_view(), name='specializations_by_department'),
    path('specializations/<int:specialization_id>/doctors/', views.DoctorsBySpecializationView.as_view(), name='doctors_by_specialization'),
    
    # Врачи
    path('doctors/', views.DoctorListView.as_view(), name='doctor-list-create'),
    path('doctors/<uuid:doctor_id>/', views.DoctorDetailView.as_view(), name='doctor-detail'),
    path('doctor-patients/', views.doctor_patients, name='doctor_patients'),
    path('resend-confirmation/', views.resend_confirmation_email, name='resend_confirmation_email'),
    path('verify-registration-code/', views.verify_registration_code, name='verify_registration_code'),
    path('resend-registration-code/', views.resend_registration_code, name='resend_registration_code'),
    
    # Регистраторы
    path('registrars/', views.RegistrarProfileListCreateView.as_view(), name='registrar-list-create'),
    path('registrars/<uuid:user__user_id>/', views.RegistrarProfileDetailView.as_view(), name='registrar-detail'),
    
    # Лаборанты
    path('lab-staff/', views.LabStaffProfileListCreateView.as_view(), name='lab-staff-list-create'),
    path('lab-staff/<uuid:user__user_id>/', views.LabStaffProfileDetailView.as_view(), name='lab-staff-detail'),
    
    # Маршруты для администратора
    path('admin/profile/', views.AdminProfileView.as_view(), name='admin_profile'),
    path('admin/check-first-login/', views.check_admin_first_login, name='check_admin_first_login'),
] 
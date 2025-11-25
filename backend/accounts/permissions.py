from rest_framework import permissions
from .models import UserRole

class IsRegistrarOrAdmin(permissions.BasePermission):
    """
    Разрешает доступ только регистраторам и администраторам.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.REGISTRAR or request.user.is_staff)
        )

class IsDoctor(permissions.BasePermission):
    """
    Разрешает доступ только врачам.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == UserRole.DOCTOR
        )
        
class IsPatient(permissions.BasePermission):
    """
    Разрешает доступ только пациентам.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == UserRole.PATIENT
        )

class IsDoctorOrRegistrarOrAdmin(permissions.BasePermission):
    """
    Разрешает доступ врачам, регистраторам и администраторам.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role in [UserRole.DOCTOR, UserRole.REGISTRAR] or request.user.is_staff)
        )

class IsLabStaffOrRegistrarOrAdmin(permissions.BasePermission):
    """
    Разрешает доступ сотрудникам лаборатории, регистраторам и администраторам.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role in [UserRole.LAB_STAFF, UserRole.REGISTRAR] or request.user.is_staff)
        )

class IsSelfOrRegistrarOrAdmin(permissions.BasePermission):
    """
    Разрешает пользователю доступ к своим данным, а также регистраторам и администраторам.
    """
    def has_object_permission(self, request, view, obj):
        return bool(
            request.user and
            request.user.is_authenticated and
            (obj.user_id == request.user.user_id or 
             request.user.role == UserRole.REGISTRAR or 
             request.user.is_staff)
        )

class IsOwnerOrStaff(permissions.BasePermission):
    """
    Разрешает доступ только владельцу объекта или персоналу.
    """
    def has_object_permission(self, request, view, obj):
        # Проверяем, есть ли у объекта атрибут user (если это модель связанная с пользователем)
        if hasattr(obj, 'user'):
            is_owner = obj.user == request.user
        # Если это модель пациента, проверяем patient_id
        elif hasattr(obj, 'patient_id'):
            is_owner = str(obj.patient_id) == str(request.user.user_id)
        # Если это модель врача, проверяем doctor_id
        elif hasattr(obj, 'doctor_id'):
            is_owner = str(obj.doctor_id) == str(request.user.user_id)
        else:
            is_owner = False
            
        is_staff = request.user.role in [UserRole.REGISTRAR, UserRole.DOCTOR, UserRole.LAB_STAFF] or request.user.is_staff
        
        return is_owner or is_staff 
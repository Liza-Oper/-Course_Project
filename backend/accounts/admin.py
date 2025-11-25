from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models import User, StaffProfile, UserToken, PushSubscription, RegistrarProfile, LabStaffProfile

class StaffProfileInline(admin.StackedInline):
    model = StaffProfile
    can_delete = False
    verbose_name_plural = 'Профиль сотрудника'

class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'first_name', 'last_name', 'patronymic', 'role', 'is_active', 'is_verified', 'created_at')
    list_filter = ('role', 'is_active', 'is_verified', 'is_staff')
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        (_('Персональная информация'), {'fields': ('first_name', 'last_name', 'patronymic', 'phone')}),
        (_('Роль'), {'fields': ('role',)}),
        (_('Разрешения'), {
            'fields': ('is_active', 'is_verified', 'is_staff', 'is_superuser', 'groups', 'user_permissions'),
        }),
        (_('Важные даты'), {'fields': ('created_at', 'updated_at')}),
    )
    readonly_fields = ('created_at', 'updated_at')
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'patronymic', 'phone', 'role', 'password1', 'password2'),
        }),
    )
    search_fields = ('email', 'first_name', 'last_name', 'patronymic', 'phone')
    ordering = ('last_name', 'first_name')
    inlines = (StaffProfileInline,)

class UserTokenAdmin(admin.ModelAdmin):
    list_display = ('user', 'token_type', 'used', 'expires_at', 'created_at')
    list_filter = ('token_type', 'used')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'user__patronymic')
    readonly_fields = ('token_id', 'created_at')

class PushSubscriptionAdmin(admin.ModelAdmin):
    list_display = ('user', 'created_at')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'user__patronymic')
    readonly_fields = ('subscription_id', 'created_at')

class RegistrarProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'experience_years', 'created_at', 'updated_at')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'user__patronymic', 'education')
    readonly_fields = ('created_at', 'updated_at')

class LabStaffProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'experience_years', 'created_at', 'updated_at')
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'user__patronymic', 'education')
    readonly_fields = ('created_at', 'updated_at')

admin.site.register(User, UserAdmin)
admin.site.register(UserToken, UserTokenAdmin)
admin.site.register(PushSubscription, PushSubscriptionAdmin)
admin.site.register(RegistrarProfile, RegistrarProfileAdmin)
admin.site.register(LabStaffProfile, LabStaffProfileAdmin)

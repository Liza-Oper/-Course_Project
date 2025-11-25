from django.contrib import admin
from .models import LabResult, PatientFile, Notification, LabTestType

class LabResultAdmin(admin.ModelAdmin):
    list_display = ('analysis_type', 'patient', 'staff', 'status', 'created_at', 'updated_at')
    list_filter = ('analysis_type', 'status', 'created_at')
    search_fields = ('patient__first_name', 'patient__last_name', 'analysis_type', 'results')
    date_hierarchy = 'created_at'
    ordering = ('-created_at',)
    raw_id_fields = ('patient', 'staff', 'appointment')

class PatientFileAdmin(admin.ModelAdmin):
    list_display = ('patient', 'uploaded_by', 'mime_type', 'created_at')
    list_filter = ('mime_type', 'created_at')
    search_fields = ('patient__first_name', 'patient__last_name', 'patient__patronymic', 'description')
    date_hierarchy = 'created_at'
    ordering = ('-created_at',)
    raw_id_fields = ('patient', 'uploaded_by')

class NotificationAdmin(admin.ModelAdmin):
    list_display = ('user', 'notification_type', 'is_read', 'created_at', 'sent_at')
    list_filter = ('notification_type', 'is_read', 'created_at')
    search_fields = ('user__first_name', 'user__last_name', 'user__patronymic', 'message')
    date_hierarchy = 'created_at'
    ordering = ('-created_at',)
    raw_id_fields = ('user',)

@admin.register(LabTestType)
class LabTestTypeAdmin(admin.ModelAdmin):
    list_display = ('name', 'description')
    search_fields = ('name',)

admin.site.register(LabResult, LabResultAdmin)
admin.site.register(PatientFile, PatientFileAdmin)
admin.site.register(Notification, NotificationAdmin)

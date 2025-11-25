from django.contrib import admin
from .models import Appointment, Blackout, DoctorWorkTime

class DoctorWorkTimeAdmin(admin.ModelAdmin):
    list_display = ('doctor', 'get_day_name', 'start_time', 'end_time', 'created_at')
    list_filter = ('day_of_week',)
    search_fields = ('doctor__first_name', 'doctor__last_name')
    ordering = ('day_of_week', 'start_time')

class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('patient', 'doctor', 'appointment_time', 'status', 'created_at')
    list_filter = ('status', 'appointment_time')
    search_fields = ('patient__first_name', 'patient__last_name', 'patient__patronymic', 'doctor__first_name', 'doctor__last_name', 'doctor__patronymic')
    date_hierarchy = 'appointment_time'
    readonly_fields = ('created_at', 'updated_at')
    ordering = ('-appointment_time',)

class BlackoutAdmin(admin.ModelAdmin):
    list_display = ('doctor', 'date', 'blackout_type', 'created_at')
    list_filter = ('blackout_type', 'date')
    search_fields = ('doctor__first_name', 'doctor__last_name', 'description')
    date_hierarchy = 'date'
    ordering = ('-date',)

admin.site.register(DoctorWorkTime, DoctorWorkTimeAdmin)
admin.site.register(Appointment, AppointmentAdmin)
admin.site.register(Blackout, BlackoutAdmin)

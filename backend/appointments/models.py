import uuid
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from accounts.models import User, Doctor, UnregisteredPatient
from django.conf import settings

class AppointmentStatus(models.TextChoices):
    SCHEDULED = 'scheduled', _('Подтверждён')
    PENDING = 'pending', _('На рассмотрении')
    CANCELLED = 'cancelled', _('Отменен')
    ATTENDED = 'attended', _('Принят')
    NOSHOW = 'noshow', _('Неявка')

class AppointmentSource(models.TextChoices):
    ONLINE = 'online', _('Онлайн')
    OFFLINE = 'offline', _('Офлайн')

class BlackoutType(models.TextChoices):
    HOLIDAY = 'holiday', _('Праздник')
    VACATION = 'vacation', _('Отпуск')
    SICK_LEAVE = 'sick_leave', _('Больничный')

class AppointmentType(models.Model):
    """Тип приема (первичный, повторный, консультация и т.д.)"""
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100, verbose_name='Название')
    description = models.TextField(null=True, blank=True, verbose_name='Описание')
    duration_minutes = models.IntegerField(default=30, verbose_name='Продолжительность (минуты)')
    color = models.CharField(max_length=20, default='#4CAF50', verbose_name='Цвет')
    is_active = models.BooleanField(default=True, verbose_name='Активен')
    
    class Meta:
        verbose_name = 'Тип приема'
        verbose_name_plural = 'Типы приемов'
        db_table = 'appointment_types'
    
    def __str__(self):
        return self.name

class DoctorWorkTime(models.Model):
    """График работы врача по дням недели"""
    DAYS_OF_WEEK = [
        (0, _('Понедельник')),
        (1, _('Вторник')),
        (2, _('Среда')),
        (3, _('Четверг')),
        (4, _('Пятница')),
        (5, _('Суббота')),
        (6, _('Воскресенье')),
    ]
    
    work_time_id = models.AutoField(primary_key=True)
    doctor = models.ForeignKey(
        Doctor, 
        on_delete=models.CASCADE, 
        related_name='work_times',
        verbose_name='Врач'
    )
    day_of_week = models.IntegerField(
        choices=DAYS_OF_WEEK, 
        verbose_name='День недели'
    )
    start_time = models.TimeField(verbose_name='Время начала')
    end_time = models.TimeField(verbose_name='Время окончания')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'График работы врача'
        verbose_name_plural = 'Графики работы врачей'
        db_table = 'doctor_work_times'
        constraints = [
            models.UniqueConstraint(
                fields=['doctor', 'day_of_week'], 
                name='uq_doctor_day_of_week'
            ),
            models.CheckConstraint(
                check=models.Q(end_time__gt=models.F('start_time')),
                name='chk_work_time_order'
            )
        ]

    def __str__(self):
        day_name = dict(self.DAYS_OF_WEEK)[self.day_of_week]
        return f"{self.doctor.get_full_name()} - {day_name} ({self.start_time} - {self.end_time})"
    
    def get_duration_hours(self):
        """Возвращает продолжительность рабочего времени в часах"""
        # Создаем временные объекты datetime для текущего дня
        today = timezone.now().date()
        start_dt = timezone.datetime.combine(today, self.start_time)
        end_dt = timezone.datetime.combine(today, self.end_time)
        duration = end_dt - start_dt
        return duration.total_seconds() / 3600
    
    def get_day_name(self):
        """Возвращает название дня недели"""
        return dict(self.DAYS_OF_WEEK)[self.day_of_week]

class Appointment(models.Model):
    appointment_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='patient_appointments',
        limit_choices_to={'role': 'patient'},
        verbose_name='Пациент',
        null=True,
        blank=True
    )
    unregistered_patient = models.ForeignKey(
        UnregisteredPatient,
        on_delete=models.CASCADE,
        related_name='appointments',
        verbose_name='Незарегистрированный пациент',
        null=True,
        blank=True
    )
    doctor = models.ForeignKey(
        Doctor, 
        on_delete=models.RESTRICT, 
        related_name='appointments',
        verbose_name='Врач'
    )
    registrar = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='registrar_appointments',
        limit_choices_to={'role': 'registrar'},
        verbose_name='Регистратор'
    )
    # Обновляем ссылку на расписание
    doctor_work_time = models.ForeignKey(
        DoctorWorkTime, 
        on_delete=models.RESTRICT, 
        related_name='appointments',
        verbose_name='График работы врача',
        null=True,
        blank=True
    )
    appointment_type = models.ForeignKey(
        AppointmentType,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='appointments',
        verbose_name='Тип приема'
    )
    appointment_time = models.DateTimeField(
        verbose_name='Время приема',
        help_text='Локальное время приема (не UTC)',
        default=timezone.now
    )
    status = models.CharField(
        max_length=20, 
        choices=AppointmentStatus.choices, 
        default=AppointmentStatus.SCHEDULED,
        verbose_name='Статус'
    )
    appointment_source = models.CharField(
        max_length=10,
        choices=AppointmentSource.choices,
        default=AppointmentSource.ONLINE,
        verbose_name='Источник записи'
    )
    reason = models.CharField(max_length=255, blank=True)
    comment = models.TextField(blank=True, null=True, verbose_name="Комментарий/причина обращения")
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Запись на прием'
        verbose_name_plural = 'Записи на прием'
        db_table = 'appointments'
        constraints = [
            models.CheckConstraint(
                check=models.Q(appointment_time__gte=models.F('created_at')),
                name='chk_not_past'
            ),
            models.CheckConstraint(
                check=(
                    models.Q(patient__isnull=False, unregistered_patient__isnull=True) | 
                    models.Q(patient__isnull=True, unregistered_patient__isnull=False)
                ),
                name='chk_one_patient_type'
            )
        ]
        indexes = [
            models.Index(fields=['doctor', 'appointment_time'], name='uq_doctor_datetime'),
            models.Index(fields=['patient', 'appointment_time'], name='uq_patient_datetime'),
            models.Index(fields=['status'], name='idx_appointments_status')
        ]

    def __str__(self):
        patient_name = None
        if self.patient:
            patient_name = self.patient.get_full_name()
        elif self.unregistered_patient:
            patient_name = self.unregistered_patient.get_full_name()
        else:
            patient_name = "[нет пациента]"
            
        doctor_name = self.doctor.get_full_name() if self.doctor else "[нет врача]"
            
        return f"{patient_name} к {doctor_name} на {self.appointment_time}"

class Blackout(models.Model):
    blackout_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    doctor = models.ForeignKey(
        Doctor, 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='blackouts',
        verbose_name='Врач'
    )
    date = models.DateField(verbose_name='Дата')
    blackout_type = models.CharField(
        max_length=20, 
        choices=BlackoutType.choices,
        verbose_name='Тип'
    )
    description = models.TextField(null=True, blank=True, verbose_name='Описание')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Нерабочий день'
        verbose_name_plural = 'Нерабочие дни'
        db_table = 'blackouts'
        constraints = [
            models.UniqueConstraint(fields=['doctor', 'date'], name='uq_doctor_date')
        ]

    def __str__(self):
        if self.doctor and hasattr(self.doctor, 'get_full_name'):
            return f"{self.get_blackout_type_display()} - {self.doctor.get_full_name()} на {self.date}"
        elif self.doctor:
            return f"{self.get_blackout_type_display()} - {str(self.doctor)} на {self.date}"
        else:
            return f"Общий {self.get_blackout_type_display()} на {self.date}"

class AppointmentNotificationType(models.TextChoices):
    APPOINTMENT_REQUEST = 'appointment_request', 'Заявка на приём'
    APPOINTMENT_CONFIRMED = 'appointment_confirmed', 'Запись подтверждена'
    APPOINTMENT_DECLINED = 'appointment_declined', 'Запись отклонена'
    NEW_APPOINTMENT = 'new_appointment', 'Новая запись'
    APPOINTMENT_MISSED = 'appointment_missed', 'Неявка на приём'

class Notification(models.Model):
    notification_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='appointment_notifications', null=True, blank=True)
    notification_type = models.CharField(max_length=32, choices=AppointmentNotificationType.choices)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    related_appointment = models.ForeignKey('Appointment', on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    for_all_registrars = models.BooleanField(default=False, verbose_name='Для всех регистраторов')

    class Meta:
        verbose_name = 'Уведомление о приёме'
        verbose_name_plural = 'Уведомления о приёмах'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_notification_type_display()} для {self.user.get_full_name()}"

class MedicalRecord(models.Model):
    """Электронная медицинская карта пациента"""
    record_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.OneToOneField(User, on_delete=models.CASCADE, related_name='medical_record', limit_choices_to={'role': 'patient'}, verbose_name='Пациент')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Медицинская карта'
        verbose_name_plural = 'Медицинские карты'
        db_table = 'medical_records'

    def __str__(self):
        if self.patient and hasattr(self.patient, 'get_full_name'):
            return f"Медицинская карта: {self.patient.get_full_name()}"
        elif self.patient:
            return f"Медицинская карта: {str(self.patient)}"
        return "Медицинская карта: [нет пациента]"

class MedicalRecordEntry(models.Model):
    """Запись в медицинской карте (визит)"""
    entry_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    medical_record = models.ForeignKey(MedicalRecord, on_delete=models.CASCADE, related_name='entries', verbose_name='Медицинская карта')
    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, related_name='medical_record_entry', verbose_name='Приём')
    doctor = models.ForeignKey(Doctor, on_delete=models.SET_NULL, null=True, related_name='medical_record_entries', verbose_name='Врач')
    visit_date = models.DateTimeField(verbose_name='Дата визита')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')
    notes = models.TextField(blank=True, null=True, verbose_name='Заметки врача')

    class Meta:
        verbose_name = 'Запись в медицинской карте'
        verbose_name_plural = 'Записи в медицинских картах'
        db_table = 'medical_record_entries'

    def __str__(self):
        return f"Запись {self.visit_date.strftime('%d.%m.%Y')} - {self.doctor.get_full_name() if self.doctor else ''}"

class Diagnosis(models.Model):
    """Диагноз, связанный с записью в карте"""
    diagnosis_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(MedicalRecordEntry, on_delete=models.CASCADE, related_name='diagnoses', verbose_name='Запись в карте')
    text = models.TextField(verbose_name='Текст диагноза')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата постановки')

    class Meta:
        verbose_name = 'Диагноз'
        verbose_name_plural = 'Диагнозы'
        db_table = 'diagnoses'

    def __str__(self):
        return self.text[:50]

class Prescription(models.Model):
    """Назначение (лекарства, процедуры)"""
    prescription_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(MedicalRecordEntry, on_delete=models.CASCADE, related_name='prescriptions', verbose_name='Запись в карте')
    text = models.TextField(verbose_name='Текст назначения')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата назначения')

    class Meta:
        verbose_name = 'Назначение'
        verbose_name_plural = 'Назначения'
        db_table = 'prescriptions'

    def __str__(self):
        return self.text[:50]

class Recommendation(models.Model):
    """Рекомендация врача"""
    recommendation_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(MedicalRecordEntry, on_delete=models.CASCADE, related_name='recommendations', verbose_name='Запись в карте')
    text = models.TextField(verbose_name='Текст рекомендации')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата рекомендации')

    class Meta:
        verbose_name = 'Рекомендация'
        verbose_name_plural = 'Рекомендации'
        db_table = 'recommendations'

    def __str__(self):
        return self.text[:50]

class TestReferral(models.Model):
    """Направление на анализы"""
    referral_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(MedicalRecordEntry, on_delete=models.CASCADE, related_name='test_referrals', verbose_name='Запись в карте')
    test_type = models.ForeignKey('lab_results.LabTestType', on_delete=models.PROTECT, related_name='referrals', verbose_name='Тип анализа')
    comment = models.TextField(blank=True, null=True, verbose_name='Комментарий врача к направлению')
    is_completed = models.BooleanField(default=False, verbose_name='Выполнено')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    
    class Meta:
        verbose_name = 'Направление на анализ'
        verbose_name_plural = 'Направления на анализы'
        db_table = 'test_referrals'
    
    def __str__(self):
        try:
            return f"Направление на {self.test_type.name} для {self.entry.medical_record.patient.get_full_name()}"
        except Exception:
            return f"Направление на {getattr(self.test_type, 'name', '?')} для [нет пациента]"

class Break(models.Model):
    break_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    doctor = models.ForeignKey(
        Doctor,
        on_delete=models.CASCADE,
        related_name='breaks',
        verbose_name='Врач'
    )
    day_of_week = models.IntegerField(choices=DoctorWorkTime.DAYS_OF_WEEK, verbose_name='День недели')
    start_time = models.TimeField(verbose_name='Начало перерыва')
    end_time = models.TimeField(verbose_name='Конец перерыва')
    description = models.CharField(max_length=255, blank=True, verbose_name='Описание')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Перерыв'
        verbose_name_plural = 'Перерывы'
        db_table = 'breaks'
        constraints = [
            models.CheckConstraint(
                check=models.Q(end_time__gt=models.F('start_time')),
                name='chk_break_time_order'
            )
        ]

    def __str__(self):
        return f"{self.doctor} {self.get_day_of_week_display()} {self.start_time}-{self.end_time}"

class UrgentAppointment(models.Model):
    urgent_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    doctor = models.ForeignKey(
        Doctor,
        on_delete=models.CASCADE,
        related_name='urgent_appointments',
        verbose_name='Врач'
    )
    date = models.DateField(verbose_name='Дата')
    time = models.TimeField(verbose_name='Время')
    description = models.CharField(max_length=255, blank=True, verbose_name='Описание')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Срочный приём'
        verbose_name_plural = 'Срочные приёмы'
        db_table = 'urgent_appointments'
        constraints = [
            models.UniqueConstraint(fields=['doctor', 'date', 'time'], name='uq_doctor_urgent_datetime')
        ]

    def __str__(self):
        return f"{self.doctor} {self.date} {self.time} (срочно)"

import uuid
import os
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from accounts.models import User
from appointments.models import Appointment
from django.contrib.postgres.fields import JSONField

# Новая модель типа анализа
class LabTestType(models.Model):
    name = models.CharField(max_length=100, unique=True, verbose_name='Тип анализа')
    description = models.TextField(blank=True, verbose_name='Описание')

    class Meta:
        verbose_name = 'Тип лабораторного анализа'
        verbose_name_plural = 'Типы лабораторных анализов'
        db_table = 'lab_test_types'

    def __str__(self):
        return self.name

class LabResultStatus(models.TextChoices):
    PENDING = 'pending', _('В ожидании')
    IN_PROGRESS = 'in_progress', _('В процессе')
    READY = 'ready', _('Готов')
    DELIVERED = 'delivered', _('Доставлен')

def lab_result_file_path(instance, filename):
    """Функция для определения пути сохранения файла результата анализа"""
    # Получаем расширение файла
    ext = filename.split('.')[-1]
    # Создаем новое имя файла с уникальным идентификатором
    new_filename = f"{instance.result_id}.{ext}"
    # Возвращаем путь с именем пациента и датой
    patient_name = f"{instance.patient.last_name}_{instance.patient.first_name}"
    return os.path.join('lab_results', patient_name, new_filename)

class LabResult(models.Model):
    result_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='lab_results',
        limit_choices_to={'role': 'patient'},
        verbose_name='Пациент'
    )
    staff = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='processed_lab_results',
        limit_choices_to={'role__in': ['lab_staff', 'registrar']},
        verbose_name='Сотрудник'
    )
    doctor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ordered_lab_results',
        limit_choices_to={'role': 'doctor'},
        verbose_name='Врач, назначивший анализ'
    )
    appointment = models.ForeignKey(
        Appointment, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='lab_results',
        verbose_name='Запись на прием'
    )
    analysis_type = models.ForeignKey(
        LabTestType,
        on_delete=models.PROTECT,
        verbose_name='Тип анализа'
    )
    results = models.TextField(null=True, blank=True, verbose_name='Результаты')
    results_data = models.JSONField(null=True, blank=True, verbose_name='Показатели (универсально)')
    comment = models.TextField(null=True, blank=True, verbose_name='Комментарий лаборанта')
    file = models.FileField(upload_to=lab_result_file_path, null=True, blank=True, verbose_name='Файл')
    status = models.CharField(
        max_length=20, 
        choices=LabResultStatus.choices, 
        default=LabResultStatus.PENDING,
        verbose_name='Статус'
    )
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')
    viewed = models.BooleanField(default=False, verbose_name='Просмотрено пациентом')

    class Meta:
        verbose_name = 'Результат анализа'
        verbose_name_plural = 'Результаты анализов'
        db_table = 'lab_results'
        indexes = [
            models.Index(fields=['patient', 'status'], name='idx_lab_patient_status')
        ]

    def __str__(self):
        return f"{self.analysis_type} - {self.patient.get_full_name()} ({self.get_status_display()})"
    
    def file_url(self):
        if self.file:
            return self.file.url
        return None

    def print_result(self):
        # Заглушка для печати (PDF/HTML)
        pass

    def send_to_doctor(self):
        # Заглушка для отправки врачу
        pass

    def send_to_patient(self):
        # Заглушка для отправки пациенту
        pass

def patient_file_path(instance, filename):
    """Функция для определения пути сохранения файла пациента"""
    # Получаем расширение файла
    ext = filename.split('.')[-1]
    # Создаем новое имя файла с уникальным идентификатором
    new_filename = f"{instance.file_id}.{ext}"
    # Возвращаем путь с именем пациента и типом файла
    patient_name = f"{instance.patient.last_name}_{instance.patient.first_name}"
    return os.path.join('patient_files', patient_name, new_filename)

class PatientFile(models.Model):
    file_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='files',
        limit_choices_to={'role': 'patient'},
        verbose_name='Пациент'
    )
    uploaded_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='uploaded_files',
        verbose_name='Загрузил'
    )
    file = models.FileField(upload_to=patient_file_path, verbose_name='Файл')
    mime_type = models.CharField(max_length=50, null=True, blank=True, verbose_name='MIME-тип')
    description = models.TextField(null=True, blank=True, verbose_name='Описание')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Файл пациента'
        verbose_name_plural = 'Файлы пациентов'
        db_table = 'patient_files'

    def __str__(self):
        return f"Файл пациента {self.patient.get_full_name()} ({self.created_at.strftime('%d.%m.%Y')})"
    
    def file_url(self):
        if self.file:
            return self.file.url
        return None

class NotificationType(models.TextChoices):
    APPOINTMENT = 'appointment', _('Запись на прием')
    LAB_RESULT = 'lab_result', _('Результат анализа')

class Notification(models.Model):
    notification_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='notifications',
        verbose_name='Пользователь'
    )
    notification_type = models.CharField(
        max_length=20, 
        choices=NotificationType.choices,
        verbose_name='Тип уведомления'
    )
    message = models.TextField(verbose_name='Сообщение')
    is_read = models.BooleanField(default=False, verbose_name='Прочитано')
    sent_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата отправки')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Уведомление'
        verbose_name_plural = 'Уведомления'
        db_table = 'notifications'
        indexes = [
            models.Index(fields=['user', 'is_read'], name='idx_notifications_unread')
        ]

    def __str__(self):
        return f"{self.get_notification_type_display()} для {self.user.get_full_name()}"

class LabResultHistory(models.Model):
    lab_result = models.ForeignKey(LabResult, on_delete=models.CASCADE, related_name='history')
    changed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='Кто изменил')
    changed_at = models.DateTimeField(auto_now_add=True, verbose_name='Когда изменено')
    field = models.CharField(max_length=100, verbose_name='Поле')
    old_value = models.TextField(null=True, blank=True, verbose_name='Старое значение')
    new_value = models.TextField(null=True, blank=True, verbose_name='Новое значение')
    comment = models.TextField(null=True, blank=True, verbose_name='Комментарий к изменению')

    class Meta:
        verbose_name = 'История изменений анализа'
        verbose_name_plural = 'История изменений анализов'
        db_table = 'lab_result_history'
        ordering = ['-changed_at']

    def __str__(self):
        return f"{self.lab_result} ({self.field}) {self.changed_at.strftime('%d.%m.%Y %H:%M')}"

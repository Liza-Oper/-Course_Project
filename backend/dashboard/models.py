from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
import uuid
from accounts.models import User

# В этом приложении мы используем материализованное представление из базы данных
# Согласно исходной схеме базы данных, мы имеем:
"""
CREATE MATERIALIZED VIEW dashboard_statistics AS
SELECT
    d.user_id                                         AS doctor_id,
    d.first_name || ' ' || d.last_name                AS doctor_name,
    COUNT(a.appointment_id) FILTER (
        WHERE a.status = 'scheduled'
          AND a.appointment_time::date = CURRENT_DATE
    ) AS appointments_today,
    COUNT(a.appointment_id) FILTER (
        WHERE a.status = 'scheduled'
          AND date_trunc('week', a.appointment_time) = date_trunc('week', CURRENT_DATE)
    ) AS appointments_week,
    COUNT(a.appointment_id) FILTER (
        WHERE a.status = 'scheduled'
          AND date_trunc('month', a.appointment_time) = date_trunc('month', CURRENT_DATE)
    ) AS appointments_month
FROM users d
LEFT JOIN appointments a ON a.doctor_id = d.user_id
WHERE d.role = 'doctor'
GROUP BY d.user_id;
"""

class ActionLog(models.Model):
    """
    Модель для логирования действий пользователей в системе.
    Таблица партиционирована по месяцам для оптимизации производительности.
    
    В базе данных это партиционированная таблица с первичным ключом (log_id, created_at).
    """
    log_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="action_logs")
    action_type = models.CharField(max_length=50)
    description = models.TextField(blank=True, null=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "action_logs"
        verbose_name = "Лог действия"
        verbose_name_plural = "Логи действий"
        managed = False  # Django не управляет этой таблицей
        # Партиционирование реализовано через SQL-миграции
        indexes = [
            models.Index(fields=['created_at']),
            models.Index(fields=['user']),
            models.Index(fields=['action_type']),
        ]

    def __str__(self):
        return f"{self.created_at:%Y-%m-%d %H:%M} — {self.action_type}"
        
    @classmethod
    def log_action(cls, user, action_type, description=None, ip_address=None, user_agent=None):
        """
        Метод-помощник для создания записи в логе действий
        """
        return cls.objects.create(
            user=user,
            action_type=action_type,
            description=description,
            ip_address=ip_address,
            user_agent=user_agent
        )

class DashboardStatistics(models.Model):
    """Модель для доступа к материализованному представлению статистики дашборда"""
    doctor_id = models.UUIDField(primary_key=True)
    doctor_name = models.CharField(max_length=255, verbose_name='Имя врача')
    appointments_today = models.IntegerField(verbose_name='Записей сегодня')
    appointments_week = models.IntegerField(verbose_name='Записей за неделю')
    appointments_month = models.IntegerField(verbose_name='Записей за месяц')

    class Meta:
        verbose_name = 'Статистика дашборда'
        verbose_name_plural = 'Статистика дашборда'
        db_table = 'dashboard_statistics'
        managed = False  # Указываем, что Django не должен управлять этой таблицей

    def __str__(self):
        return f"Статистика: {self.doctor_name}"

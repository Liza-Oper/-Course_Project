from celery import shared_task
from django.db import connection
from celery.schedules import crontab
from django.utils import timezone
from clinic_registry.celery import app
import logging

logger = logging.getLogger(__name__)

@shared_task
def refresh_dashboard_statistics():
    """
    Задача для обновления материализованного представления dashboard_statistics
    """
    with connection.cursor() as cursor:
        cursor.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY dashboard_statistics")
    return "Материализованное представление dashboard_statistics обновлено"

@shared_task
def create_action_logs_partition():
    """
    Задача для создания партиции action_logs на следующий месяц
    """
    with connection.cursor() as cursor:
        cursor.execute("SELECT create_next_month_partition()")
    return f"Создана партиция для action_logs на следующий месяц"

@shared_task
def update_dashboard_statistics():
    """
    Обновление материализованного представления со статистикой дашборда.
    Эта задача может быть вызвана периодически или вручную через панель администратора.
    """
    try:
        logger.info("Обновление материализованного представления dashboard_statistics")
        with connection.cursor() as cursor:
            # CONCURRENTLY позволяет обновлять представление без блокировки
            cursor.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY dashboard_statistics")
        logger.info("Обновление материализованного представления dashboard_statistics завершено")
        return True
    except Exception as e:
        logger.error(f"Ошибка при обновлении материализованного представления: {str(e)}")
        return False

def force_refresh_materialized_view():
    """
    Принудительное обновление материализованного представления.
    В отличие от таска, выполняется синхронно в текущем потоке.
    Возвращает True в случае успеха, False в случае ошибки.
    """
    try:
        with connection.cursor() as cursor:
            cursor.execute("REFRESH MATERIALIZED VIEW dashboard_statistics")
        return True
    except Exception as e:
        logger.error(f"Ошибка при принудительном обновлении представления: {str(e)}")
        return False

# Регистрация периодических задач
@app.on_after_finalize.connect
def setup_periodic_tasks(sender, **kwargs):
    # Обновление статистики каждый час
    sender.add_periodic_task(
        crontab(minute=0, hour='*/1'),
        refresh_dashboard_statistics.s(),
        name='refresh_dashboard_statistics_every_hour'
    )
    
    # Создание новой партиции в первый день каждого месяца
    sender.add_periodic_task(
        crontab(minute=0, hour=0, day_of_month=1),
        create_action_logs_partition.s(),
        name='create_action_logs_partition_monthly'
    ) 
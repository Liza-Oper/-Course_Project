from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from dashboard.models import ActionLog
import uuid
from django.utils import timezone
from django.db import connection

User = get_user_model()

class Command(BaseCommand):
    help = 'Тестирование логирования действий'

    def handle(self, *args, **options):
        # Проверяем, есть ли хотя бы один пользователь в системе
        user = None
        try:
            user = User.objects.first()
        except:
            self.stdout.write(self.style.WARNING('В системе нет пользователей. Создаем тестового пользователя...'))
            # Создаем тестового администратора
            user = User.objects.create_superuser(
                email='admin@example.com',
                password='admin123',
                first_name='Admin',
                last_name='User'
            )
            self.stdout.write(self.style.SUCCESS(f'Создан пользователь: {user.email}'))
        
        # Создаем несколько записей в логе
        for i in range(1, 11):
            ActionLog.objects.create(
                log_id=uuid.uuid4(),
                user=user,
                action_type=f'test_action_{i}',
                description=f'Тестовая запись {i}',
                ip_address='127.0.0.1',
                user_agent='Test User Agent',
                created_at=timezone.now()
            )
        
        self.stdout.write(self.style.SUCCESS('Создано 10 тестовых записей в логе'))
        
        # Получаем и выводим последние записи
        logs = ActionLog.objects.all().order_by('-created_at')[:5]
        
        self.stdout.write(self.style.NOTICE('Последние 5 записей в логе:'))
        for log in logs:
            self.stdout.write(f'- {log.created_at} | {log.action_type} | {log.description}')
            
        # Выводим статистику по партициям
        self.stdout.write(self.style.NOTICE('\nСтатистика по партициям:'))
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    child.relname AS partition_name,
                    pg_size_pretty(pg_relation_size(child.oid)) AS size,
                    pg_size_pretty(pg_total_relation_size(child.oid)) AS total_size
                FROM pg_inherits
                JOIN pg_class parent ON pg_inherits.inhparent = parent.oid
                JOIN pg_class child ON pg_inherits.inhrelid = child.oid
                JOIN pg_namespace nmsp_parent ON nmsp_parent.oid = parent.relnamespace
                JOIN pg_namespace nmsp_child ON nmsp_child.oid = child.relnamespace
                WHERE parent.relname='action_logs'
                ORDER BY child.relname;
            """)
            partitions = cursor.fetchall()
            
            if partitions:
                for partition in partitions:
                    self.stdout.write(f'- {partition[0]}: размер = {partition[1]}, всего = {partition[2]}')
            else:
                self.stdout.write(self.style.WARNING('Не найдено партиций для таблицы action_logs')) 
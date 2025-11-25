import os
import uuid
from django.core.management.base import BaseCommand
from django.utils import timezone
from accounts.models import User, UserRole

class Command(BaseCommand):
    help = 'Создает администратора с моковыми данными'

    def handle(self, *args, **options):
        # Проверяем, существует ли уже администратор
        admin_exists = User.objects.filter(role=UserRole.ADMIN).exists()
        
        if admin_exists:
            self.stdout.write(self.style.WARNING('Администратор уже существует в системе.'))
            return
            
        # Создаем администратора с моковыми данными
        admin = User.objects.create_user(
            email='admin@clinic.ru',
            password='Admin123!',
            first_name='Администратор',
            last_name='Клиники',
            patronymic='',
            phone='+79001234567',
            birth_date=None,  # При первом входе админ должен заполнить эти данные
            gender=None,      # При первом входе админ должен заполнить эти данные
            address='',       # При первом входе админ должен заполнить эти данные
            role=UserRole.ADMIN,
            is_staff=True,
            is_superuser=True,
            is_active=True,
            is_verified=True,
            is_first_login=True,
        )
        
        self.stdout.write(self.style.SUCCESS(f'Администратор успешно создан: {admin.email}'))
        self.stdout.write(self.style.SUCCESS(f'Логин: admin@clinic.ru'))
        self.stdout.write(self.style.SUCCESS(f'Пароль: Admin123!')) 
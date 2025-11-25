import os
import uuid
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from accounts.models import User, UserRole

class Command(BaseCommand):
    help = 'Создает пациента с указанным email и паролем'

    def add_arguments(self, parser):
        parser.add_argument('email', type=str, help='Email нового пациента')
        parser.add_argument('password', type=str, help='Пароль нового пациента')

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']

        if User.objects.filter(email=email).exists():
            raise CommandError(f'Пользователь с email {email} уже существует.')

        try:
            patient = User.objects.create_user(
                email=email,
                password=password,
                first_name='Имя', # Моковые данные
                last_name='Фамилия', # Моковые данные
                patronymic='',
                phone='',
                birth_date=None,
                gender=None,
                address='',
                role=UserRole.PATIENT,
                is_staff=False,
                is_superuser=False,
                is_active=True,
                is_verified=True,
                is_first_login=True,
            )
            self.stdout.write(self.style.SUCCESS(f'Пациент успешно создан: {patient.email}'))
            self.stdout.write(self.style.SUCCESS(f'Логин: {email}'))
            self.stdout.write(self.style.SUCCESS(f'Пароль: {password}'))
        except Exception as e:
            raise CommandError(f'Ошибка при создании пациента: {e}') 
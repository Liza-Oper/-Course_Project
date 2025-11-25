from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from appointments.models import Schedule, Appointment, AppointmentStatus
import datetime
import random
import uuid

User = get_user_model()

class Command(BaseCommand):
    help = 'Создает тестовые данные для системы'

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE('Создание тестовых данных...'))
        
        # Очистка данных
        self.clean_data()
        
        # Создание пользователей
        self.create_users()
        
        # Создание расписаний для врачей
        self.create_schedules()
        
        # Создание записей на прием
        self.create_appointments()
        
        self.stdout.write(self.style.SUCCESS('Тестовые данные успешно созданы'))
    
    def clean_data(self):
        """Очистка существующих данных для тестов"""
        self.stdout.write('Удаление существующих тестовых данных...')
        Appointment.objects.all().delete()
        Schedule.objects.all().delete()
        User.objects.filter(email__startswith='test_').delete()
    
    def create_users(self):
        """Создание тестовых пользователей разных ролей"""
        self.stdout.write('Создание тестовых пользователей...')
        
        # Создаем регистратора, если его еще нет в системе
        if not User.objects.filter(role='registrar').exists():
            registrar = User.objects.create_user(
                email='registrar@example.com',
                password='registrar123',
                first_name='Регистратор',
                last_name='Поликлиники',
                role='registrar',
                is_verified=True
            )
            self.stdout.write(f'Создан регистратор: {registrar.email}')
        
        # Создаем врачей
        doctors = []
        for i in range(1, 4):
            doctor = User.objects.create_user(
                email=f'test_doctor{i}@example.com',
                password=f'doctor{i}123',
                first_name=f'Врач{i}',
                last_name=f'Семейный',
                role='doctor',
                is_verified=True
            )
            doctors.append(doctor)
            self.stdout.write(f'Создан врач: {doctor.email}')
        
        # Создаем лаборанта
        lab_staff = User.objects.create_user(
            email='test_lab@example.com',
            password='lab123',
            first_name='Лаборант',
            last_name='Петров',
            role='lab_staff',
            is_verified=True
        )
        self.stdout.write(f'Создан лаборант: {lab_staff.email}')
        
        # Создаем пациентов
        patients = []
        for i in range(1, 6):
            patient = User.objects.create_user(
                email=f'test_patient{i}@example.com',
                password=f'patient{i}123',
                first_name=f'Пациент{i}',
                last_name=f'Иванов',
                role='patient',
                is_verified=True
            )
            patients.append(patient)
            self.stdout.write(f'Создан пациент: {patient.email}')
        
        return {
            'doctors': doctors,
            'patients': patients,
            'lab_staff': lab_staff,
            'registrar': User.objects.filter(role='registrar').first()
        }
    
    def create_schedules(self):
        """Создание расписаний для врачей"""
        self.stdout.write('Создание расписаний врачей...')
        
        # Получаем всех врачей
        doctors = User.objects.filter(role='doctor')
        
        today = timezone.now().date()
        
        # Для каждого врача создаем расписание на ближайшие 14 дней
        for doctor in doctors:
            for day_offset in range(14):
                # Пропускаем выходные (суббота и воскресенье)
                day = today + datetime.timedelta(days=day_offset)
                if day.weekday() >= 5:  # 5: суббота, 6: воскресенье
                    continue
                
                # Создаем расписание на этот день
                Schedule.objects.create(
                    doctor=doctor,
                    day=day,
                    start_time=datetime.time(9, 0),  # 9:00
                    end_time=datetime.time(17, 0)    # 17:00
                )
                self.stdout.write(f'Создано расписание для {doctor.get_full_name()} на {day}')
    
    def create_appointments(self):
        """Создание записей на прием"""
        self.stdout.write('Создание записей на прием...')
        
        # Получаем всех пациентов
        patients = User.objects.filter(role='patient')
        if not patients:
            self.stdout.write(self.style.WARNING('Нет пациентов для создания записей'))
            return
        
        # Получаем расписания только на будущие даты (+1 день)
        # Для соблюдения ограничения chk_not_past
        tomorrow = timezone.now().date() + datetime.timedelta(days=1)
        schedules = Schedule.objects.filter(day__gte=tomorrow)
        
        if not schedules:
            self.stdout.write(self.style.WARNING('Нет будущих расписаний для создания записей'))
            return
        
        # Получаем регистратора
        registrar = User.objects.filter(role='registrar').first()
        
        # Для каждого пациента создаем несколько записей
        for patient in patients:
            # Количество записей для этого пациента (от 1 до 3)
            num_appointments = random.randint(1, 3)
            
            for _ in range(num_appointments):
                # Выбираем случайное расписание
                schedule = random.choice(schedules)
                
                # Генерируем случайное время в рамках расписания
                hour = random.randint(
                    schedule.start_time.hour,
                    schedule.end_time.hour - 1
                )
                minute = random.choice([0, 15, 30, 45])
                
                # Создаем aware datetime объект с учетом часового пояса
                naive_datetime = datetime.datetime.combine(
                    schedule.day,
                    datetime.time(hour, minute)
                )
                appointment_time = timezone.make_aware(naive_datetime)
                
                # Создаем запись
                Appointment.objects.create(
                    appointment_id=uuid.uuid4(),
                    patient=patient,
                    doctor=schedule.doctor,
                    registrar=registrar,
                    schedule=schedule,
                    appointment_time=appointment_time,
                    status=AppointmentStatus.SCHEDULED
                )
                self.stdout.write(
                    f'Создана запись для {patient.get_full_name()} '
                    f'к {schedule.doctor.get_full_name()} '
                    f'на {appointment_time}'
                ) 
from appointments.models import DoctorWorkTime
from accounts.models import Doctor, User
from django.db import connection, transaction
import traceback

# ID врача, для которого создаем расписание
doctor_id = '07f0e3bc-3547-41c6-9e9b-f75d4a0451e0'

try:
    doctor = Doctor.objects.get(doctor_id=doctor_id)
    print(f'Создаем расписание для врача: {doctor.user.get_full_name()}')
    print(f'ID доктора: {doctor.doctor_id}')
    print(f'ID пользователя: {doctor.user.user_id}')
    
    # Удаляем существующее расписание для врача
    deleted = DoctorWorkTime.objects.filter(doctor=doctor).delete()
    print(f'Удалено записей: {deleted}')
    
    # Используем прямой SQL-запрос для создания записей в обход Django ORM
    # поскольку есть проблема с ограничением внешнего ключа
    
    with transaction.atomic():
        with connection.cursor() as cursor:
            for day in range(5):  # ПН-ПТ (0-4)
                query = """
                INSERT INTO doctor_work_times (doctor_id, day_of_week, start_time, end_time, created_at, updated_at)
                VALUES (%s, %s, %s, %s, NOW(), NOW())
                """
                params = [
                    doctor.doctor_id,
                    day,
                    '09:00',
                    '17:00'
                ]
                
                try:
                    print(f"Выполняем запрос: {query} с параметрами {params}")
                    cursor.execute(query, params)
                    print(f"Запись для дня {day} создана!")
                except Exception as e:
                    print(f"Ошибка при создании записи для дня {day}: {e}")
                    raise
    
    # Проверяем результат
    work_times = DoctorWorkTime.objects.filter(doctor=doctor)
    print(f"\nСоздано записей расписания: {work_times.count()}")
    for wt in work_times:
        print(f"- День {wt.day_of_week}: {wt.start_time} - {wt.end_time}")
    
except Doctor.DoesNotExist:
    print(f'Врач с ID {doctor_id} не найден')
except Exception as e:
    print(f'Ошибка: {e}')
    print(traceback.format_exc()) 
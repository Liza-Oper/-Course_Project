from appointments.models import DoctorWorkTime
from accounts.models import Doctor, User
import traceback

# ID врача, для которого создаем расписание
doctor_id = '07f0e3bc-3547-41c6-9e9b-f75d4a0451e0'

try:
    doctor = Doctor.objects.get(doctor_id=doctor_id)
    print(f'Создаем расписание для врача: {doctor.user.get_full_name()}')
    print(f'ID доктора: {doctor.doctor_id}')
    print(f'ID пользователя: {doctor.user.user_id}')
    
    # Проверяем структуру модели
    print('\nПоля модели DoctorWorkTime:')
    for field in DoctorWorkTime._meta.fields:
        print(f'- {field.name}: {field.get_internal_type()}')
        if field.get_internal_type() == 'ForeignKey':
            print(f'  - related_model: {field.related_model}')
            print(f'  - to_field: {field.remote_field.field_name}')
    
    # Удаляем существующее расписание для врача
    deleted = DoctorWorkTime.objects.filter(doctor=doctor).delete()
    print(f'Удалено записей: {deleted}')
    
    # Создаем тестовую запись чтобы увидеть ошибку
    try:
        test_slot = DoctorWorkTime(
            doctor=doctor,
            day_of_week=0,
            start_time='09:00',
            end_time='17:00'
        )
        print(f'Создаем тестовую запись: {test_slot.__dict__}')
        test_slot.save()
        print('Тестовая запись успешно создана!')
    except Exception as e:
        print(f'Ошибка при создании тестовой записи: {e}')
        print(traceback.format_exc())
    
    # Проверяем имена таблиц
    print('\nИнформация о таблицах:')
    print(f'Doctor._meta.db_table = {Doctor._meta.db_table}')
    print(f'User._meta.db_table = {User._meta.db_table}')
    print(f'DoctorWorkTime._meta.db_table = {DoctorWorkTime._meta.db_table}')
    
except Doctor.DoesNotExist:
    print(f'Врач с ID {doctor_id} не найден')
except Exception as e:
    print(f'Ошибка: {e}')
    print(traceback.format_exc()) 
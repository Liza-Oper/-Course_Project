from accounts.models import Doctor, User
from appointments.models import DoctorWorkTime

doctor_id = '07f0e3bc-3547-41c6-9e9b-f75d4a0451e0'

try:
    doctor = Doctor.objects.get(doctor_id=doctor_id)
    print(f'Доктор: {doctor}')
    print(f'ID доктора: {doctor.doctor_id}')
    print(f'Пользователь: {doctor.user}')
    print(f'ID пользователя: {doctor.user.user_id}')
    
    # Проверяем, существует ли пользователь с таким ID
    try:
        user = User.objects.get(user_id=doctor.user.user_id)
        print(f'Пользователь найден: {user}')
    except User.DoesNotExist:
        print(f'Пользователь с ID {doctor.user.user_id} не найден!')
    
    # Проверяем существующие записи расписания
    slots = DoctorWorkTime.objects.filter(doctor=doctor)
    print(f'Количество записей расписания: {slots.count()}')
    
    # Выводим параметры для создания записи
    print('\nПараметры для создания записи:')
    print(f'doctor.doctor_id = {doctor.doctor_id}')
    print(f'doctor.user.user_id = {doctor.user.user_id}')
    
    # Проверяем структуру модели
    print('\nПоля модели DoctorWorkTime:')
    for field in DoctorWorkTime._meta.fields:
        print(f'- {field.name}: {field.get_internal_type()}')
        
        # Если поле - ForeignKey, выводим дополнительную информацию
        if field.get_internal_type() == 'ForeignKey':
            print(f'  - related_model: {field.related_model}')
            print(f'  - to_field: {field.remote_field.field_name}')
    
    # Выводим ограничения модели
    print('\nОграничения модели DoctorWorkTime:')
    for constraint in DoctorWorkTime._meta.constraints:
        print(f'- {constraint.name}: {constraint}')
    
except Doctor.DoesNotExist:
    print(f'Врач с ID {doctor_id} не найден')
except Exception as e:
    print(f'Ошибка: {e}') 
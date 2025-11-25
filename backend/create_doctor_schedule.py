from appointments.models import DoctorWorkTime
from accounts.models import Doctor

# ID врача, для которого создаем расписание
doctor_id = '07f0e3bc-3547-41c6-9e9b-f75d4a0451e0'

try:
    doctor = Doctor.objects.get(doctor_id=doctor_id)
    print(f'Создаем расписание для врача: {doctor.user.get_full_name()}')
    
    # Удаляем существующее расписание для врача
    DoctorWorkTime.objects.filter(doctor=doctor).delete()
    
    # Создаем расписание на рабочие дни недели (пн-пт, 0-4)
    work_times = []
    for day in range(5):
        work_times.append(DoctorWorkTime(
            doctor=doctor,
            day_of_week=day,
            start_time='09:00',
            end_time='17:00'
        ))
    
    # Сохраняем все записи
    created = DoctorWorkTime.objects.bulk_create(work_times)
    print(f'Создано записей расписания: {len(created)}')
    
except Doctor.DoesNotExist:
    print(f'Врач с ID {doctor_id} не найден')
except Exception as e:
    print(f'Ошибка: {e}') 
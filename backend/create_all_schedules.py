from appointments.models import DoctorWorkTime
from accounts.models import Doctor
import traceback

try:
    # Получаем всех докторов
    doctors = Doctor.objects.all()
    print(f"Найдено докторов: {doctors.count()}")
    
    for doctor in doctors:
        print(f"\nСоздаем расписание для врача: {doctor.user.get_full_name()}")
        print(f"ID доктора: {doctor.doctor_id}")
        print(f"ID пользователя: {doctor.user.user_id}")
        
        # Удаляем существующее расписание для врача
        deleted = DoctorWorkTime.objects.filter(doctor=doctor).delete()
        print(f"Удалено записей: {deleted}")
        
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
        try:
            created = DoctorWorkTime.objects.bulk_create(work_times)
            print(f"Создано записей расписания: {len(created)}")
        except Exception as e:
            print(f"Ошибка при создании расписания: {e}")
            continue
        
        # Проверяем результат
        slots = DoctorWorkTime.objects.filter(doctor=doctor)
        print(f"Количество записей в БД: {slots.count()}")
        days = {0: 'Понедельник', 1: 'Вторник', 2: 'Среда', 3: 'Четверг', 4: 'Пятница', 5: 'Суббота', 6: 'Воскресенье'}
        for slot in slots:
            print(f"- {days[slot.day_of_week]}: {slot.start_time} - {slot.end_time}")
    
except Exception as e:
    print(f'Ошибка: {e}')
    print(traceback.format_exc()) 
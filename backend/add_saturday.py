from appointments.models import DoctorWorkTime
from accounts.models import Doctor
import traceback

try:
    doctors = Doctor.objects.all()
    print(f"Найдено докторов: {doctors.count()}")
    
    for doctor in doctors:
        print(f"\nДобавляем субботнее расписание для врача: {doctor.user.get_full_name()}")
        print(f"ID доктора: {doctor.doctor_id}")
        
        # Удаляем существующие субботние слоты
        deleted = DoctorWorkTime.objects.filter(doctor=doctor, day_of_week=5).delete()
        if deleted[0] > 0:
            print(f"Удалено существующих субботних слотов: {deleted[0]}")
        
        # Создаем новый слот для субботы
        try:
            saturday_slot = DoctorWorkTime(
                doctor=doctor,
                day_of_week=5,  # Суббота
                start_time='10:00',
                end_time='14:00'
            )
            saturday_slot.save()
            print("Субботнее расписание успешно добавлено!")
        except Exception as e:
            print(f"Ошибка при создании субботнего расписания: {e}")
            continue
        
        # Проверяем все слоты врача
        days = {0: 'Понедельник', 1: 'Вторник', 2: 'Среда', 3: 'Четверг', 4: 'Пятница', 5: 'Суббота', 6: 'Воскресенье'}
        slots = DoctorWorkTime.objects.filter(doctor=doctor).order_by('day_of_week')
        print(f"Всего слотов: {slots.count()}")
        for slot in slots:
            print(f"- {days[slot.day_of_week]}: {slot.start_time} - {slot.end_time}")
            
except Exception as e:
    print(f"Общая ошибка: {e}")
    print(traceback.format_exc()) 
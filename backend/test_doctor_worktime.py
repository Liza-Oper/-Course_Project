from appointments.models import DoctorWorkTime
from accounts.models import Doctor
import traceback

try:
    doctor = Doctor.objects.first()
    if doctor:
        print(f'Доктор: {doctor}')
        print(f'ID доктора: {doctor.doctor_id}')
        print(f'ID пользователя: {doctor.user.user_id}')
        
        # Пробуем создать новый слот расписания для субботы
        try:
            # Сначала проверим, существует ли уже такой слот
            existing = DoctorWorkTime.objects.filter(doctor=doctor, day_of_week=5)  # Суббота
            if existing.exists():
                print(f'Уже существует {existing.count()} слотов для субботы')
                for slot in existing:
                    print(f'- {slot.start_time} - {slot.end_time}')
                # Удалим существующие слоты
                existing.delete()
                print("Существующие слоты для субботы удалены")
            
            # Создаем новый слот
            slot = DoctorWorkTime(
                doctor=doctor,
                day_of_week=5,  # Суббота
                start_time='10:00',
                end_time='14:00'
            )
            slot.save()
            print('Новый слот для субботы успешно создан!')
            
            # Проверяем все слоты
            all_slots = DoctorWorkTime.objects.filter(doctor=doctor)
            print(f'\nВсе слоты ({all_slots.count()}):')
            days = {0: 'Понедельник', 1: 'Вторник', 2: 'Среда', 3: 'Четверг', 4: 'Пятница', 5: 'Суббота', 6: 'Воскресенье'}
            for s in all_slots:
                print(f'- {days[s.day_of_week]}: {s.start_time} - {s.end_time}')
                
        except Exception as e:
            print(f'Ошибка при создании слота: {e}')
            print(traceback.format_exc())
    else:
        print('Нет докторов в базе данных.')
        
except Exception as e:
    print(f'Общая ошибка: {e}')
    print(traceback.format_exc()) 
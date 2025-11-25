"""
Скрипт для просмотра графиков работы врачей
"""
import os
import django

# Настраиваем Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_registry.settings')
django.setup()

# Импортируем модели после настройки Django
from appointments.models import DoctorWorkTime
from accounts.models import User

def print_work_times():
    doctors = User.objects.filter(role='doctor')
    print(f"Найдено {doctors.count()} врачей")
    
    work_times = DoctorWorkTime.objects.all().select_related('doctor')
    print(f"Создано {work_times.count()} графиков работы\n")
    
    # Для каждого врача выводим его график работы
    for doctor in doctors:
        print(f"График работы врача: {doctor.get_full_name()}")
        doctor_work_times = DoctorWorkTime.objects.filter(doctor=doctor).order_by('day_of_week')
        
        if doctor_work_times.exists():
            for wt in doctor_work_times:
                print(f"  • {wt.get_day_name()}: {wt.start_time.strftime('%H:%M')} - {wt.end_time.strftime('%H:%M')}")
        else:
            print("  У этого врача нет графика работы")
        
        print("")  # Пустая строка для разделения

if __name__ == "__main__":
    print_work_times() 
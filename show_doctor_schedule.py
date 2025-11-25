import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from appointments.models import DoctorWorkTime

DAYS = {
    0: 'Понедельник',
    1: 'Вторник',
    2: 'Среда',
    3: 'Четверг',
    4: 'Пятница',
    5: 'Суббота',
    6: 'Воскресенье'
}

data = DoctorWorkTime.objects.values(
    'doctor__first_name',
    'doctor__last_name',
    'day_of_week',
    'start_time',
    'end_time'
).order_by('doctor__last_name', 'doctor__first_name', 'day_of_week')

print('Графики работы врачей:')
current_doctor = None

for item in data:
    doctor = f"{item['doctor__first_name']} {item['doctor__last_name']}"
    if doctor != current_doctor:
        print(f"\nВрач: {doctor}")
        current_doctor = doctor
    
    day_name = DAYS[item['day_of_week']]
    print(f"  {day_name}: {item['start_time']} - {item['end_time']}") 
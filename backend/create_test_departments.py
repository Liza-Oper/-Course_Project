import os
import django

# Настраиваем Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_registry.settings')
django.setup()

# Импортируем нашу модель
from accounts.models import Department

# Создаем тестовые отделения
def create_test_departments():
    departments = [
        {'name': 'Кардиология', 'description': 'Отделение специализируется на диагностике и лечении заболеваний сердца и сосудов'},
        {'name': 'Неврология', 'description': 'Отделение занимается диагностикой и лечением заболеваний центральной и периферической нервной системы'},
        {'name': 'Хирургия', 'description': 'Хирургическое отделение проводит операции различной сложности'},
        {'name': 'Педиатрия', 'description': 'Отделение детского здоровья и развития'},
        {'name': 'Терапия', 'description': 'Общее терапевтическое отделение'},
    ]
    
    created = []
    for dept_data in departments:
        dept, created_flag = Department.objects.get_or_create(
            name=dept_data['name'],
            defaults={'description': dept_data['description']}
        )
        if created_flag:
            created.append(dept.name)
    
    if created:
        print(f"Созданы отделения: {', '.join(created)}")
    else:
        print("Все отделения уже существуют")

if __name__ == '__main__':
    create_test_departments() 
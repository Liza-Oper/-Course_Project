import os
import django

# Настраиваем Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_registry.settings')
django.setup()

from django.db import connection

def create_departments_table():
    cursor = connection.cursor()
    
    # Проверка существования таблицы
    cursor.execute("""
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public'
        AND table_name = 'departments'
    );
    """)
    table_exists = cursor.fetchone()[0]
    
    if table_exists:
        print("Таблица departments уже существует!")
        return
    
    # Создание таблицы departments
    cursor.execute("""
    CREATE TABLE departments (
        department_id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    """)
    
    # Добавляем индекс для ускорения поиска
    cursor.execute("CREATE INDEX idx_department_name ON departments (name);")
    
    # Создаем тестовые отделения
    departments = [
        ('Кардиология', 'Отделение специализируется на диагностике и лечении заболеваний сердца и сосудов'),
        ('Неврология', 'Отделение занимается диагностикой и лечением заболеваний центральной и периферической нервной системы'),
        ('Хирургия', 'Хирургическое отделение проводит операции различной сложности'),
        ('Педиатрия', 'Отделение детского здоровья и развития'),
        ('Терапия', 'Общее терапевтическое отделение'),
    ]
    
    for name, description in departments:
        cursor.execute(
            "INSERT INTO departments (name, description) VALUES (%s, %s);",
            [name, description]
        )
    
    connection.commit()
    print("Таблица departments успешно создана и заполнена тестовыми данными!")

if __name__ == '__main__':
    create_departments_table() 
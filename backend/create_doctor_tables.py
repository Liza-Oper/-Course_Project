import os
import django

# Настраиваем Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_registry.settings')
django.setup()

from django.db import connection
import uuid

def create_doctor_tables():
    cursor = connection.cursor()
    
    # Проверка существования таблицы специализаций
    cursor.execute("""
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public'
        AND table_name = 'specializations'
    );
    """)
    specializations_table_exists = cursor.fetchone()[0]
    
    # Проверка существования таблицы докторов
    cursor.execute("""
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public'
        AND table_name = 'doctors'
    );
    """)
    doctors_table_exists = cursor.fetchone()[0]
    
    # Если обе таблицы уже существуют, выходим
    if specializations_table_exists and doctors_table_exists:
        print("Таблицы specializations и doctors уже существуют!")
        return
    
    # Создание таблицы специализаций
    if not specializations_table_exists:
        cursor.execute("""
        CREATE TABLE specializations (
            specialization_id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description TEXT,
            department_id INTEGER REFERENCES departments(department_id) ON DELETE SET NULL,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        """)
        
        # Добавляем индекс для ускорения поиска
        cursor.execute("CREATE INDEX idx_specialization_name ON specializations (name);")
        cursor.execute("CREATE INDEX idx_specialization_dept ON specializations (department_id);")
        
        # Создаем тестовые специализации, связанные с отделениями
        specializations = [
            # Кардиология
            ('Кардиолог', 'Диагностика и лечение заболеваний сердечно-сосудистой системы', 1),
            ('Аритмолог', 'Лечение нарушений сердечного ритма', 1),
            ('Кардиохирург', 'Хирургическое лечение болезней сердца', 1),
            
            # Неврология
            ('Невролог', 'Диагностика и лечение заболеваний нервной системы', 2),
            ('Нейрохирург', 'Хирургическое лечение заболеваний нервной системы', 2),
            
            # Хирургия
            ('Общий хирург', 'Проведение общих хирургических операций', 3),
            ('Торакальный хирург', 'Операции на органах грудной клетки', 3),
            ('Абдоминальный хирург', 'Операции на органах брюшной полости', 3),
            
            # Педиатрия
            ('Педиатр', 'Лечение детей всех возрастов', 4),
            ('Детский невролог', 'Лечение заболеваний нервной системы у детей', 4),
            ('Детский хирург', 'Хирургические операции у детей', 4),
            
            # Терапия
            ('Терапевт', 'Общая диагностика и лечение взрослых пациентов', 5),
            ('Пульмонолог', 'Лечение заболеваний дыхательной системы', 5),
            ('Гастроэнтеролог', 'Лечение заболеваний желудочно-кишечного тракта', 5),
        ]
        
        for name, description, department_id in specializations:
            cursor.execute(
                "INSERT INTO specializations (name, description, department_id) VALUES (%s, %s, %s);",
                [name, description, department_id]
            )
        
        print("Таблица specializations успешно создана и заполнена тестовыми данными!")
    
    # Создание таблицы докторов (связь с users и specializations)
    if not doctors_table_exists:
        cursor.execute("""
        CREATE TABLE doctors (
            doctor_id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
            specialization_id INTEGER REFERENCES specializations(specialization_id) ON DELETE SET NULL,
            department_id INTEGER REFERENCES departments(department_id) ON DELETE SET NULL,
            experience_years INTEGER DEFAULT 0,
            education TEXT,
            additional_info TEXT,
            is_available BOOLEAN DEFAULT TRUE,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            CONSTRAINT unique_doctor_user UNIQUE (user_id)
        );
        """)
        
        # Добавляем индексы для ускорения поиска
        cursor.execute("CREATE INDEX idx_doctor_user ON doctors (user_id);")
        cursor.execute("CREATE INDEX idx_doctor_specialization ON doctors (specialization_id);")
        cursor.execute("CREATE INDEX idx_doctor_department ON doctors (department_id);")
        
        print("Таблица doctors успешно создана!")
        
        # Получим пользователей с ролью DOCTOR для создания записей в таблице doctors
        cursor.execute("""
        SELECT user_id FROM users WHERE role = 'doctor';
        """)
        
        doctor_users = cursor.fetchall()
        
        # Получим все специализации для случайного назначения докторам
        cursor.execute("""
        SELECT specialization_id, department_id FROM specializations;
        """)
        
        specializations_data = cursor.fetchall()
        
        if doctor_users and specializations_data:
            # Импортируем модуль random для случайного выбора специализации
            import random
            
            # Создадим записи докторов для всех пользователей с ролью doctor
            for i, (user_id,) in enumerate(doctor_users):
                # Выбираем случайную специализацию
                spec_index = i % len(specializations_data) if i < len(specializations_data) else random.randint(0, len(specializations_data) - 1)
                specialization_id, department_id = specializations_data[spec_index]
                
                # Генерируем UUID для doctor_id
                doctor_id = str(uuid.uuid4())
                
                # Опыт работы - случайное число от 1 до 30 лет
                experience = random.randint(1, 30)
                
                # Образование - примеры
                educations = [
                    "Московский государственный медицинский университет им. И.М. Сеченова",
                    "Российский национальный исследовательский медицинский университет им. Н.И. Пирогова",
                    "Санкт-Петербургский государственный медицинский университет",
                    "Первый Московский государственный медицинский университет"
                ]
                education = random.choice(educations)
                
                cursor.execute(
                    """
                    INSERT INTO doctors 
                    (doctor_id, user_id, specialization_id, department_id, experience_years, education, is_available, is_active) 
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    [doctor_id, user_id, specialization_id, department_id, experience, education, True, True]
                )
            
            print(f"Создано {len(doctor_users)} записей в таблице doctors")
        else:
            print("Нет пользователей с ролью doctor или специализаций для создания записей в таблице doctors")
    
    # Обновляем таблицу staff_profiles, добавляя связь с department_id, если это не было сделано ранее
    cursor.execute("""
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_name = 'staff_profiles' 
    AND column_name = 'department_id';
    """)
    
    department_column_exists = cursor.fetchone() is not None
    
    if not department_column_exists:
        cursor.execute("""
        ALTER TABLE staff_profiles
        ADD COLUMN department_id INTEGER REFERENCES departments(department_id) ON DELETE SET NULL;
        """)
        
        print("Добавлен столбец department_id в таблицу staff_profiles")
    
    # Обновляем существующие записи staff_profiles
    cursor.execute("""
    UPDATE staff_profiles sp
    SET department_id = d.department_id
    FROM doctors d
    WHERE sp.user_id = d.user_id
    AND sp.department_id IS NULL;
    """)
    
    connection.commit()
    print("Все изменения успешно применены!")

if __name__ == '__main__':
    create_doctor_tables() 
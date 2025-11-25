from accounts.models import Doctor, User
from django.db import connection, transaction
import traceback
import uuid

try:
    # Получаем всех докторов
    doctors = Doctor.objects.all()
    
    print(f"Найдено докторов: {doctors.count()}")
    for doctor in doctors:
        print(f"\nДоктор: {doctor}")
        print(f"ID доктора: {doctor.doctor_id}")
        print(f"ID пользователя: {doctor.user.user_id}")
        
        # Используем прямой SQL-запрос для обновления ID доктора
        with transaction.atomic():
            with connection.cursor() as cursor:
                # Перед обновлением нужно удалить все связанные записи
                cursor.execute("""
                DELETE FROM doctor_work_times WHERE doctor_id = %s
                """, [doctor.doctor_id])
                print(f"Расписания удалены")
                
                # Обновляем ID доктора, чтобы оно совпадало с ID пользователя
                cursor.execute("""
                UPDATE doctors 
                SET doctor_id = %s 
                WHERE doctor_id = %s
                """, [doctor.user.user_id, doctor.doctor_id])
                print(f"ID доктора обновлено на {doctor.user.user_id}")
    
    # Проверяем результат
    doctors = Doctor.objects.all()
    print("\nОбновленные ID докторов:")
    for doctor in doctors:
        print(f"- {doctor}: {doctor.doctor_id} (пользователь: {doctor.user.user_id})")
        if str(doctor.doctor_id) == str(doctor.user.user_id):
            print("  ID совпадают ✓")
        else:
            print("  ID НЕ совпадают ✗")
    
except Exception as e:
    print(f'Ошибка: {e}')
    print(traceback.format_exc()) 
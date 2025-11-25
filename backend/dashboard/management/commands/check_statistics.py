from django.core.management.base import BaseCommand
from django.db import connection

class Command(BaseCommand):
    help = 'Проверка материализованного представления dashboard_statistics'

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE('Содержимое материализованного представления dashboard_statistics:'))
        with connection.cursor() as cursor:
            cursor.execute('SELECT * FROM dashboard_statistics')
            data = cursor.fetchall()
            
            if data:
                for row in data:
                    self.stdout.write(f'Врач ID: {row[0]}, Врач: {row[1]}, '
                                      f'Приемы сегодня: {row[2]}, Приемы за неделю: {row[3]}, '
                                      f'Приемы за месяц: {row[4]}')
            else:
                self.stdout.write(self.style.WARNING('Материализованное представление пусто'))
                
            # Посчитаем количество врачей
            cursor.execute('SELECT COUNT(*) FROM users WHERE role = %s', ['doctor'])
            doctor_count = cursor.fetchone()[0]
            self.stdout.write(f'Всего врачей в системе: {doctor_count}')
            
            # Если в статистике нет данных, но есть врачи, выведем их
            if not data and doctor_count > 0:
                self.stdout.write(self.style.NOTICE('\nСписок врачей:'))
                cursor.execute('''
                    SELECT user_id, first_name, last_name, email 
                    FROM users 
                    WHERE role = 'doctor'
                ''')
                doctors = cursor.fetchall()
                for doctor in doctors:
                    self.stdout.write(f'ID: {doctor[0]}, Имя: {doctor[1]} {doctor[2]}, Email: {doctor[3]}')
            
            # Обновим материализованное представление
            self.stdout.write(self.style.NOTICE('\nОбновляем материализованное представление...'))
            cursor.execute('REFRESH MATERIALIZED VIEW dashboard_statistics')
            
            # Проверим данные после обновления
            self.stdout.write(self.style.NOTICE('\nСодержимое после обновления:'))
            cursor.execute('SELECT * FROM dashboard_statistics')
            data_after = cursor.fetchall()
            
            if data_after:
                for row in data_after:
                    self.stdout.write(f'Врач ID: {row[0]}, Врач: {row[1]}, '
                                      f'Приемы сегодня: {row[2]}, Приемы за неделю: {row[3]}, '
                                      f'Приемы за месяц: {row[4]}')
            else:
                self.stdout.write(self.style.WARNING('Материализованное представление пусто после обновления')) 
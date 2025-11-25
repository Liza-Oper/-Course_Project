from django.db import migrations

class Migration(migrations.Migration):
    dependencies = [
        ('dashboard', '0001_initial'),
        ('accounts', '0001_initial'),
        ('appointments', '0001_initial'),
    ]

    operations = [
        migrations.RunSQL(
            # Создание материализованного представления для статистики
            """
            CREATE MATERIALIZED VIEW dashboard_statistics AS
            SELECT
                d.user_id AS doctor_id,
                d.first_name || ' ' || d.last_name AS doctor_name,
                COALESCE(COUNT(a.appointment_id) FILTER (
                    WHERE a.status = 'scheduled'
                    AND a.appointment_time::date = CURRENT_DATE
                ), 0) AS appointments_today,
                COALESCE(COUNT(a.appointment_id) FILTER (
                    WHERE a.status = 'scheduled'
                    AND date_trunc('week', a.appointment_time) = date_trunc('week', CURRENT_DATE)
                ), 0) AS appointments_week,
                COALESCE(COUNT(a.appointment_id) FILTER (
                    WHERE a.status = 'scheduled'
                    AND date_trunc('month', a.appointment_time) = date_trunc('month', CURRENT_DATE)
                ), 0) AS appointments_month
            FROM users d
            LEFT JOIN appointments a ON a.doctor_id = d.user_id
            WHERE d.role = 'doctor'
            GROUP BY d.user_id;
            
            -- Создаем индекс на материализованном представлении
            CREATE UNIQUE INDEX idx_dashboard_statistics_doctor_id ON dashboard_statistics (doctor_id);
            """,
            
            # Удаление при откате миграции
            """
            DROP MATERIALIZED VIEW IF EXISTS dashboard_statistics;
            """
        ),
        
        # Создание партиционированной таблицы action_logs
        migrations.RunSQL(
            """
            -- Создаем партиционированную таблицу action_logs
            CREATE TABLE action_logs (
                log_id UUID NOT NULL,
                user_id UUID,
                action_type VARCHAR(50) NOT NULL,
                description TEXT,
                ip_address INET,
                user_agent TEXT,
                created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
            ) PARTITION BY RANGE (created_at);
            
            -- Создаем первую партицию для текущего месяца
            CREATE TABLE action_logs_default PARTITION OF action_logs
            DEFAULT;
            
            -- Создаем PK и FK на партиционированной таблице
            ALTER TABLE action_logs ADD PRIMARY KEY (log_id, created_at);
            ALTER TABLE action_logs ADD CONSTRAINT fk_action_logs_user
                FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL;
                
            -- Создаем индексы для ускорения поиска
            CREATE INDEX idx_action_logs_created_at ON action_logs (created_at);
            CREATE INDEX idx_action_logs_user_id ON action_logs (user_id);
            CREATE INDEX idx_action_logs_action_type ON action_logs (action_type);
            """,
            
            # Откат партиционирования при необходимости
            """
            -- При откате просто удаляем таблицу
            DROP TABLE IF EXISTS action_logs CASCADE;
            
            -- Удаляем материализованное представление
            DROP MATERIALIZED VIEW IF EXISTS dashboard_statistics;
            """
        ),
    ] 
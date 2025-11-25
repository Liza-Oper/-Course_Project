from django.db import migrations

class Migration(migrations.Migration):
    dependencies = [
        ('dashboard', '0002_create_materialized_view'),
    ]

    operations = [
        migrations.RunSQL(
            # Создание функции для автоматического создания партиций
            """
            -- Функция для создания партиции на следующий месяц
            CREATE OR REPLACE FUNCTION create_next_month_partition()
            RETURNS void AS $$
            DECLARE
                next_month_start DATE;
                next_month_end DATE;
                partition_name TEXT;
            BEGIN
                -- Вычисляем дату начала и конца следующего месяца
                next_month_start := date_trunc('month', current_date + interval '1 month');
                next_month_end := date_trunc('month', next_month_start + interval '1 month');
                
                -- Формируем имя партиции в формате action_logs_YYYYMM
                partition_name := 'action_logs_' || to_char(next_month_start, 'YYYYMM');
                
                -- Проверяем, существует ли уже такая партиция
                PERFORM 1
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE c.relname = partition_name AND n.nspname = 'public';
                
                -- Если партиция не существует, создаем её
                IF NOT FOUND THEN
                    EXECUTE format(
                        'CREATE TABLE %I PARTITION OF action_logs
                         FOR VALUES FROM (%L) TO (%L)',
                        partition_name,
                        next_month_start,
                        next_month_end
                    );
                    
                    RAISE NOTICE 'Создана партиция % для периода с % по %',
                        partition_name, next_month_start, next_month_end;
                END IF;
            END;
            $$ LANGUAGE plpgsql;
            
            -- Вызываем функцию сразу для создания партиции на следующий месяц
            SELECT create_next_month_partition();
            
            -- Создаем текущую партицию для текущего месяца
            DO $$
            DECLARE
                current_month_start DATE;
                current_month_end DATE;
                partition_name TEXT;
            BEGIN
                current_month_start := date_trunc('month', current_date);
                current_month_end := date_trunc('month', current_date + interval '1 month');
                partition_name := 'action_logs_' || to_char(current_month_start, 'YYYYMM');
                
                -- Проверяем, существует ли уже такая партиция
                PERFORM 1
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE c.relname = partition_name AND n.nspname = 'public';
                
                -- Если партиция не существует, создаем её
                IF NOT FOUND THEN
                    EXECUTE format(
                        'CREATE TABLE %I PARTITION OF action_logs
                         FOR VALUES FROM (%L) TO (%L)',
                        partition_name,
                        current_month_start,
                        current_month_end
                    );
                    
                    RAISE NOTICE 'Создана партиция % для периода с % по %',
                        partition_name, current_month_start, current_month_end;
                END IF;
            END $$;
            """,
            
            # Откат при необходимости
            """
            -- Удаляем функцию
            DROP FUNCTION IF EXISTS create_next_month_partition();
            """
        ),
    ] 
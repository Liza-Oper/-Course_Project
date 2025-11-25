from django.db import migrations

def forwards_func(apps, schema_editor):
    Appointment = apps.get_model('appointments', 'Appointment')
    Appointment.objects.filter(status='completed').update(status='attended')

class Migration(migrations.Migration):
    dependencies = [
        ('appointments', '0006_alter_appointment_status_testreferral'),
    ]

    operations = [
        migrations.RunPython(forwards_func),
    ]

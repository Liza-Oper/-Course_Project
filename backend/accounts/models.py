import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

class UserRole(models.TextChoices):
    DOCTOR = 'doctor', _('Врач')
    REGISTRAR = 'registrar', _('Регистратор')
    LAB_STAFF = 'lab_staff', _('Сотрудник лаборатории')
    PATIENT = 'patient', _('Пациент')
    ADMIN = 'admin', _('Администратор')

class Gender(models.TextChoices):
    MALE = 'male', _('Мужской')
    FEMALE = 'female', _('Женский')

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email должен быть указан')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('is_verified', True)
        extra_fields.setdefault('role', UserRole.ADMIN)  # Для админа используем роль ADMIN
        extra_fields.setdefault('is_first_login', True)  # Устанавливаем флаг первого входа
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser должен иметь is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser должен иметь is_superuser=True.')
        
        return self.create_user(email, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    user_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    first_name = models.CharField(max_length=50, verbose_name='Имя')
    last_name = models.CharField(max_length=50, verbose_name='Фамилия')
    patronymic = models.CharField(max_length=50, null=True, blank=True, verbose_name='Отчество')
    email = models.EmailField(unique=True, verbose_name='Email')
    phone = models.CharField(max_length=20, unique=False, null=True, blank=True, verbose_name='Телефон')
    birth_date = models.DateField(null=True, blank=True, verbose_name='Дата рождения')
    gender = models.CharField(max_length=10, choices=Gender.choices, null=True, blank=True, verbose_name='Пол')
    profile_photo = models.ImageField(upload_to='profile_photos/', null=True, blank=True, verbose_name='Фото профиля')
    address = models.CharField(max_length=255, null=True, blank=True, verbose_name='Адрес')
    role = models.CharField(
        max_length=20, 
        choices=UserRole.choices, 
        default=UserRole.PATIENT,
        verbose_name='Роль'
    )
    is_active = models.BooleanField(default=True, verbose_name='Активен')
    is_verified = models.BooleanField(default=False, verbose_name='Подтвержден')
    is_staff = models.BooleanField(default=False, verbose_name='Персонал')
    is_first_login = models.BooleanField(default=False, verbose_name='Первый вход')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    class Meta:
        verbose_name = 'Пользователь'
        verbose_name_plural = 'Пользователи'
        db_table = 'users'

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.email})"
    
    def get_full_name(self):
        if self.patronymic:
            return f"{self.last_name} {self.first_name} {self.patronymic}"
        return f"{self.last_name} {self.first_name}"
    
    def get_short_name(self):
        return self.first_name

# Новая модель для незарегистрированных пациентов
class UnregisteredPatient(models.Model):
    patient_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    first_name = models.CharField(max_length=50, verbose_name='Имя')
    last_name = models.CharField(max_length=50, verbose_name='Фамилия')
    patronymic = models.CharField(max_length=50, null=True, blank=True, verbose_name='Отчество')
    phone = models.CharField(max_length=20, verbose_name='Телефон')
    gender = models.CharField(max_length=10, choices=Gender.choices, verbose_name='Пол')
    birth_date = models.DateField(verbose_name='Дата рождения')
    address = models.CharField(max_length=255, null=True, blank=True, verbose_name='Адрес')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Незарегистрированный пациент'
        verbose_name_plural = 'Незарегистрированные пациенты'
        db_table = 'unregistered_patients'

    def __str__(self):
        if self.patronymic:
            return f"{self.last_name} {self.first_name} {self.patronymic}"
        return f"{self.last_name} {self.first_name}"
    
    def get_full_name(self):
        if self.patronymic:
            return f"{self.last_name} {self.first_name} {self.patronymic}"
        return f"{self.last_name} {self.first_name}"

class Department(models.Model):
    department_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100, verbose_name='Название')
    description = models.TextField(null=True, blank=True, verbose_name='Описание')
    is_active = models.BooleanField(default=True, verbose_name='Активно')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Отделение'
        verbose_name_plural = 'Отделения'
        db_table = 'departments'
        ordering = ['name']

    def __str__(self):
        return self.name

class Specialization(models.Model):
    specialization_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100, verbose_name='Название')
    description = models.TextField(null=True, blank=True, verbose_name='Описание')
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='specializations', verbose_name='Отделение')
    is_active = models.BooleanField(default=True, verbose_name='Активно')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Специализация'
        verbose_name_plural = 'Специализации'
        db_table = 'specializations'
        ordering = ['name']

    def __str__(self):
        return self.name

class Doctor(models.Model):
    doctor_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, verbose_name='ID врача')
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        to_field='user_id',
        primary_key=False,
        related_name='doctor',
        verbose_name='Пользователь'
    )
    specialization_id = models.ForeignKey(
        Specialization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='specialization_id',
        related_name='doctors',
        verbose_name='ID специализации'
    )
    department_id = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='department_id',
        related_name='doctors',
        verbose_name='ID отделения'
    )
    experience_years = models.IntegerField(default=0, verbose_name='Опыт работы (лет)')
    education = models.TextField(null=True, blank=True, verbose_name='Образование')
    services = models.TextField(null=True, blank=True, verbose_name='Предоставляемые услуги')
    additional_info = models.TextField(null=True, blank=True, verbose_name='Дополнительная информация')
    is_available = models.BooleanField(default=True, verbose_name='Доступен для записи')
    is_active = models.BooleanField(default=True, verbose_name='Активен')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Врач'
        verbose_name_plural = 'Врачи'
        db_table = 'doctors'

    def __str__(self):
        return f"Врач: {self.user.get_full_name()}"
    
    def get_full_name(self):
        """Метод для получения полного имени врача"""
        return self.user.get_full_name()

    def save(self, *args, **kwargs):
        # Установка doctor_id равным user_id при создании записи
        if not self.doctor_id:
            self.doctor_id = self.user.user_id
        super().save(*args, **kwargs)

class StaffProfile(models.Model):
    user = models.OneToOneField(
        User, 
        on_delete=models.CASCADE, 
        primary_key=True, 
        related_name='staff_profile',
        verbose_name='Пользователь'
    )
    specialty = models.CharField(max_length=100, null=True, blank=True, verbose_name='Специальность')
    bio = models.TextField(null=True, blank=True, verbose_name='Биография')
    department = models.ForeignKey(
        Department, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='staff',
        verbose_name='Отделение'
    )

    class Meta:
        verbose_name = 'Профиль сотрудника'
        verbose_name_plural = 'Профили сотрудников'
        db_table = 'staff_profiles'

    def __str__(self):
        return f"Профиль: {self.user.get_full_name()}"

class UserToken(models.Model):
    TOKEN_TYPES = (
        ('password_reset', 'Сброс пароля'),
        ('email_confirm', 'Подтверждение email'),
    )

    token_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tokens', verbose_name='Пользователь')
    token = models.CharField(max_length=128, unique=True, verbose_name='Токен')
    token_type = models.CharField(max_length=30, choices=TOKEN_TYPES, verbose_name='Тип токена')
    expires_at = models.DateTimeField(verbose_name='Истекает')
    used = models.BooleanField(default=False, verbose_name='Использован')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Токен пользователя'
        verbose_name_plural = 'Токены пользователей'
        db_table = 'user_tokens'

    def __str__(self):
        return f"{self.token_type} для {self.user.email}"
    
    def is_expired(self):
        return timezone.now() > self.expires_at

class RegistrarProfile(models.Model):
    user = models.OneToOneField(
        User, 
        on_delete=models.CASCADE, 
        primary_key=True, 
        related_name='registrar_profile',
        verbose_name='Пользователь'
    )
    experience_years = models.IntegerField(default=0, verbose_name='Опыт работы (лет)')
    education = models.TextField(null=True, blank=True, verbose_name='Образование')
    additional_info = models.TextField(null=True, blank=True, verbose_name='Дополнительная информация')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Профиль регистратора'
        verbose_name_plural = 'Профили регистраторов'
        db_table = 'registrar_profiles'

    def __str__(self):
        return f"Регистратор: {self.user.get_full_name()}"

class LabStaffProfile(models.Model):
    user = models.OneToOneField(
        User, 
        on_delete=models.CASCADE, 
        primary_key=True, 
        related_name='lab_staff_profile',
        verbose_name='Пользователь'
    )
    experience_years = models.IntegerField(default=0, verbose_name='Опыт работы (лет)')
    education = models.TextField(null=True, blank=True, verbose_name='Образование')
    additional_info = models.TextField(null=True, blank=True, verbose_name='Дополнительная информация')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')

    class Meta:
        verbose_name = 'Профиль сотрудника лаборатории'
        verbose_name_plural = 'Профили сотрудников лаборатории'
        db_table = 'lab_staff_profiles'

    def __str__(self):
        return f"Лаборант: {self.user.get_full_name()}"

class PushSubscription(models.Model):
    subscription_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='push_subscriptions',
        verbose_name='Пользователь'
    )
    endpoint = models.TextField(unique=True, verbose_name='Endpoint')
    p256dh = models.TextField(verbose_name='P256DH Key')
    auth = models.TextField(verbose_name='Auth Key')
    created_at = models.DateTimeField(default=timezone.now, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Push-подписка'
        verbose_name_plural = 'Push-подписки'
        db_table = 'push_subscriptions'

    def __str__(self):
        return f"Push подписка для {self.user.email}"

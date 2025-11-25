from rest_framework import serializers
from .models import User, StaffProfile, PushSubscription, UserToken, UserRole, Department, Specialization, Doctor, UnregisteredPatient, Gender, RegistrarProfile, LabStaffProfile

class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['department_id', 'name', 'description', 'is_active']

class SpecializationSerializer(serializers.ModelSerializer):
    department = DepartmentSerializer(read_only=True)
    department_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    
    class Meta:
        model = Specialization
        fields = ['specialization_id', 'name', 'description', 'department', 'department_id', 'is_active']
    
    def validate_department_id(self, value):
        if value and not Department.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("Выбранное отделение не существует или неактивно")
        return value


class UserSerializer(serializers.ModelSerializer):
    doctor_id = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['user_id', 'email', 'first_name', 'last_name', 'patronymic', 'phone', 
                  'birth_date', 'profile_photo', 'address', 'gender', 'role', 'is_active', 'is_verified', 'created_at', 'doctor_id']
        read_only_fields = ['user_id', 'is_active', 'is_verified', 'created_at']

    def get_doctor_id(self, obj):
        # Если пользователь - врач, возвращаем doctor_id, иначе None
        if obj.role == 'doctor' and hasattr(obj, 'doctor') and obj.doctor:
            return str(obj.doctor.doctor_id)
        return None

class DoctorSerializer(serializers.ModelSerializer):
    # Варианты чтения/записи для полей пользователя через nested user.*
    first_name   = serializers.CharField(source='user.first_name', read_only=False)
    last_name    = serializers.CharField(source='user.last_name',  read_only=False)
    patronymic   = serializers.CharField(source='user.patronymic', read_only=False)
    email        = serializers.EmailField(source='user.email',    read_only=False)
    phone        = serializers.CharField(source='user.phone',     read_only=False)

    # Новые поля
    gender = serializers.ChoiceField(
        choices=Gender.choices,
        source='user.gender',
        required=False,
        allow_null=True
    )

    birth_date  = serializers.DateField(source='user.birth_date',   read_only=False, required=False, allow_null=True)
    address     = serializers.CharField(source='user.address',      read_only=False, required=False, allow_blank=True, allow_null=True)
    specialization_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    department_id     = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    # Выводим названия FK
    specialization_name = serializers.CharField(
         source='specialization_id.name',
         read_only=True
     )
    department_name     = serializers.CharField(
         source='department_id.name',
         read_only=True
     )

    class Meta:
        model = Doctor
        fields = [
            'doctor_id',
            'first_name','last_name','patronymic','email','phone',
            'gender','birth_date','address',
            'specialization_id','specialization_name',
            'department_id','department_name',
            'experience_years','education','services','additional_info',
            'is_available','is_active',
            'created_at','updated_at'
        ]
        read_only_fields = ['doctor_id','created_at','updated_at','specialization_name','department_name']

    def update(self, instance, validated_data):
        # 1) Обновляем User
        user_data = validated_data.pop('user', {})
        user_changed = False

        for attr in ['first_name','last_name','patronymic','email','phone','gender','birth_date','address']:
            if attr in user_data:
                setattr(instance.user, attr, user_data[attr])
                user_changed = True
        if user_changed:
            instance.user.save()

        # 2) Обрабатываем FK-поля
        if 'specialization_id' in validated_data:
            instance.specialization_id_id = validated_data.pop('specialization_id')
        if 'department_id' in validated_data:
            instance.department_id_id = validated_data.pop('department_id')

        # 3) Остальные поля Doctor
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()
        return instance

class DoctorBriefSerializer(serializers.ModelSerializer):
    """Сокращенный сериализатор для списка врачей"""
    full_name = serializers.SerializerMethodField()
    specialization_name = serializers.CharField(source='specialization_id.name', read_only=True)
    department_name = serializers.CharField(source='department_id.name', read_only=True)
    
    class Meta:
        model = Doctor
        fields = [
            'doctor_id', 'full_name', 'specialization_name', 'department_name', 
            'experience_years', 'is_available'
        ]
    
    def get_full_name(self, obj):
        return obj.user.get_full_name() if obj.user else ""
        
    def to_representation(self, instance):
        data = super().to_representation(instance)
        if data.get('specialization_name') is None:
            data['specialization_name'] = 'Не указано'
        if data.get('department_name') is None:
            data['department_name'] = 'Не указано'
        return data

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'patronymic', 'phone', 'gender', 'birth_date', 'address', 'password', 'password_confirm', 'role']
    
    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError("Пароли не совпадают")
        return data
    
    def validate_role(self, value):
        # Пациенты могут регистрироваться сами, остальные роли только через админку
        if value != UserRole.PATIENT:
            raise serializers.ValidationError("Регистрация доступна только для пациентов")
        return value
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        return User.objects.create_user(**validated_data)

class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'patronymic', 'phone', 'gender', 'birth_date', 'profile_photo', 'address']

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)
    confirm_password = serializers.CharField(required=True)
    
    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError("Новые пароли не совпадают")
        return data

class StaffProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StaffProfile
        fields = ['specialty', 'bio']

class PushSubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PushSubscription
        fields = ['endpoint', 'p256dh', 'auth']
    
    def create(self, validated_data):
        user = self.context['request'].user
        validated_data['user'] = user
        return PushSubscription.objects.create(**validated_data)

class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField(required=True)
    password = serializers.CharField(required=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(required=True, style={'input_type': 'password'})
    
    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError("Пароли не совпадают")
        return data
        
class EmailVerificationSerializer(serializers.Serializer):
    token = serializers.CharField(required=True)

class UnregisteredPatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnregisteredPatient
        fields = ['patient_id', 'first_name', 'last_name', 'patronymic', 'phone', 'gender', 'birth_date', 'address', 'created_at', 'updated_at']
        read_only_fields = ['patient_id', 'created_at', 'updated_at']

class AdminProfileSerializer(serializers.Serializer):
    """Сериализатор для администратора при первом входе и редактировании профиля"""
    first_name = serializers.CharField(required=True)
    last_name = serializers.CharField(required=True)
    patronymic = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=True)
    phone = serializers.CharField(required=True)
    password = serializers.CharField(write_only=True, required=False)
    password_confirm = serializers.CharField(write_only=True, required=False)
    is_first_login = serializers.BooleanField(read_only=True)
    
    def validate(self, data):
        if 'password' in data and 'password_confirm' in data:
            if data['password'] != data['password_confirm']:
                raise serializers.ValidationError({"password_confirm": "Пароли не совпадают"})
        return data
    
    def update(self, instance, validated_data):
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.patronymic = validated_data.get('patronymic', instance.patronymic)
        instance.phone = validated_data.get('phone', instance.phone)
        if 'email' in validated_data:
            instance.email = validated_data['email']
        
        if 'password' in validated_data and validated_data['password']:
            instance.set_password(validated_data['password'])
            # Если пользователь изменил пароль, значит это уже не первый вход
            instance.is_first_login = False
            
        instance.save()
        return instance 

class DoctorCreateSerializer(serializers.ModelSerializer):
    # Поля пользователя (write-only)
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    patronymic = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(write_only=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    gender = serializers.ChoiceField(choices=Gender.choices, write_only=True, required=False, allow_null=True)
    birth_date = serializers.DateField(write_only=True, required=False, allow_null=True)
    address    = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True)


    # Полевые связи для врача (write-only)
    specialization_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    department_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    # Оставшиеся поля модели Doctor
    experience_years = serializers.IntegerField(default=0)
    education = serializers.CharField(required=False, allow_blank=True)
    services = serializers.CharField(required=False, allow_blank=True)
    additional_info = serializers.CharField(required=False, allow_blank=True)
    is_available = serializers.BooleanField(default=True)
    is_active = serializers.BooleanField(default=True)

    class Meta:
        model = Doctor
        fields = [
            'doctor_id',
            'first_name', 'last_name', 'patronymic', 'email', 'phone', 'password', 'gender', 'birth_date', 'address',
            'specialization_id', 'department_id',
            'experience_years', 'education', 'services', 'additional_info',
            'is_available', 'is_active'
        ]
        read_only_fields = ['doctor_id']

    def validate_specialization_id(self, value):
        if value is not None and not Specialization.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("Выбранная специализация не существует или неактивна")
        return value

    def validate_department_id(self, value):
        if value is not None and not Department.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("Выбранное отделение не существует или неактивно")
        return value

    def create(self, validated_data):
        # Вытаскиваем поля пользователя
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')
        patronymic = validated_data.pop('patronymic', '')
        gender     = validated_data.pop('gender', None)
        birth_date = validated_data.pop('birth_date', None)
        address    = validated_data.pop('address', None)
        email = validated_data.pop('email')
        phone = validated_data.pop('phone', '')
        password = validated_data.pop('password')

        # Создаём пользователя
        user = User.objects.create_user(
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
            patronymic=patronymic,
            phone=phone,
            role=UserRole.DOCTOR,
            gender=gender,
            birth_date=birth_date,
            address=address,
            is_staff=True  # <-- всегда сотрудник
        )

        # Pop связей по FK
        specialization_id = validated_data.pop('specialization_id', None)
        department_id = validated_data.pop('department_id', None)

        # Создаём профиль врача
        doctor = Doctor.objects.create(
            user=user,
            specialization_id_id=specialization_id,
            department_id_id=department_id,
            experience_years=validated_data.get('experience_years', 0),
            education=validated_data.get('education', ''),
            services=validated_data.get('services', ''),
            additional_info=validated_data.get('additional_info', ''),
            is_available=validated_data.get('is_available', True),
            is_active=validated_data.get('is_active', True)
        )
        return doctor

class RegistrarProfileSerializer(serializers.ModelSerializer):
    # Поля пользователя (read-only)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    patronymic = serializers.CharField(source='user.patronymic', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    phone = serializers.CharField(source='user.phone', read_only=True)
    
    class Meta:
        model = RegistrarProfile
        fields = [
            'user', 'first_name', 'last_name', 'patronymic', 'email', 'phone',
            'experience_years', 'education', 'additional_info',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user', 'created_at', 'updated_at']

class RegistrarProfileCreateSerializer(serializers.ModelSerializer):
    # Поля пользователя (write-only)
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    patronymic = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(write_only=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    gender = serializers.ChoiceField(choices=Gender.choices, write_only=True)
    birth_date = serializers.DateField(write_only=True, required=False, allow_null=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True)
    
    class Meta:
        model = RegistrarProfile
        fields = [
            'first_name', 'last_name', 'patronymic', 'email', 'phone', 'password',
            'gender', 'birth_date', 'address',
            'experience_years', 'education', 'additional_info'
        ]
    
    def create(self, validated_data):
        # Извлекаем поля пользователя
        user_data = {
            'first_name': validated_data.pop('first_name'),
            'last_name': validated_data.pop('last_name'),
            'email': validated_data.pop('email'),
            'password': validated_data.pop('password'),
            'role': UserRole.REGISTRAR,
            'is_staff': True,  # <-- всегда сотрудник
            'gender': validated_data.pop('gender'),
            'birth_date': validated_data.pop('birth_date'),
            'address': validated_data.pop('address'),
        }
        # Опциональные поля пользователя
        if 'patronymic' in validated_data:
            user_data['patronymic'] = validated_data.pop('patronymic')
        if 'phone' in validated_data:
            user_data['phone'] = validated_data.pop('phone')
        # Создаем пользователя
        user = User.objects.create_user(**user_data)
        # Создаем профиль регистратора
        registrar_profile = RegistrarProfile.objects.create(
            user=user,
            **validated_data
        )
        return registrar_profile

class RegistrarProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RegistrarProfile
        fields = ['experience_years', 'education', 'additional_info']
    
    def update(self, instance, validated_data):
        # Обновляем поля
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        return instance

class LabStaffProfileSerializer(serializers.ModelSerializer):
    # Поля пользователя (read-only)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    patronymic = serializers.CharField(source='user.patronymic', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    phone = serializers.CharField(source='user.phone', read_only=True)
    
    class Meta:
        model = LabStaffProfile
        fields = [
            'user', 'first_name', 'last_name', 'patronymic', 'email', 'phone',
            'experience_years', 'education', 'additional_info',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user', 'created_at', 'updated_at']

class LabStaffProfileCreateSerializer(serializers.ModelSerializer):
    # Поля пользователя (write-only)
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    patronymic = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(write_only=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    gender = serializers.ChoiceField(choices=Gender.choices, write_only=True)
    birth_date = serializers.DateField(write_only=True, required=False, allow_null=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = LabStaffProfile
        fields = [
            'first_name', 'last_name', 'patronymic', 'email', 'phone', 'password',
            'gender', 'birth_date', 'address',
            'experience_years', 'education', 'additional_info'
        ]
    
    def create(self, validated_data):
        # Извлекаем поля пользователя
        user_data = {
            'first_name': validated_data.pop('first_name'),
            'last_name': validated_data.pop('last_name'),
            'email': validated_data.pop('email'),
            'password': validated_data.pop('password'),
            'role': UserRole.LAB_STAFF,
            'is_staff': True,  # <-- всегда сотрудник
            'gender': validated_data.pop('gender'),
            'birth_date': validated_data.pop('birth_date'),
            'address': validated_data.pop('address'),
        }
        # Опциональные поля пользователя
        if 'patronymic' in validated_data:
            user_data['patronymic'] = validated_data.pop('patronymic')
        if 'phone' in validated_data:
            user_data['phone'] = validated_data.pop('phone')
        # Создаем пользователя
        user = User.objects.create_user(**user_data)
        # Создаем профиль лаборанта
        lab_staff_profile = LabStaffProfile.objects.create(
            user=user,
            **validated_data
        )
        return lab_staff_profile

class LabStaffProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LabStaffProfile
        fields = ['experience_years', 'education', 'additional_info']
    
    def update(self, instance, validated_data):
        # Обновляем поля
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        return instance

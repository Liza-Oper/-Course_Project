import re
from .models import ActionLog

class ActionLogMiddleware:
    """
    Middleware для логирования действий пользователей в системе.
    Автоматически создает записи в таблице action_logs для отслеживаемых действий.
    """
    
    # Список путей API, которые нужно отслеживать
    TRACKED_PATHS = [
        r'^/api/accounts/register/',
        r'^/api/accounts/token/',
        r'^/api/appointments/appointments/',
        r'^/api/lab-results/lab-results/',
        r'^/api/dashboard/refresh-statistics/',
    ]
    
    # Действия, соответствующие HTTP методам
    ACTION_TYPES = {
        'GET': 'view',
        'POST': 'create',
        'PUT': 'update',
        'PATCH': 'update',
        'DELETE': 'delete',
    }
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Выполняем запрос
        response = self.get_response(request)
        
        # Логируем только успешные запросы (коды 2xx)
        if 200 <= response.status_code < 300:
            self.log_action(request)
        
        return response
    
    def log_action(self, request):
        # Логируем только запросы к API от аутентифицированных пользователей
        if not request.path.startswith('/api/') or not request.user.is_authenticated:
            return
        
        # Проверяем, соответствует ли путь отслеживаемым паттернам
        path_match = any(re.match(pattern, request.path) for pattern in self.TRACKED_PATHS)
        if not path_match:
            return
        
        # Определяем тип действия по HTTP методу
        action_type = self.ACTION_TYPES.get(request.method, 'other')
        
        # Формируем описание действия
        description = f"{action_type.capitalize()} at {request.path}"
        
        # Получаем IP-адрес пользователя
        ip_address = self.get_client_ip(request)
        
        # Получаем User-Agent
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        
        # Логируем действие
        ActionLog.log_action(
            user=request.user,
            action_type=action_type,
            description=description,
            ip_address=ip_address,
            user_agent=user_agent
        )
    
    @staticmethod
    def get_client_ip(request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip 
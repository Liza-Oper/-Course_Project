import React from 'react';
import { Box, Card, CardContent, Typography, IconButton, Avatar } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

/**
 * Компонент карточки для дашборда
 * @param {object} props - Свойства компонента
 * @param {string} props.title - Заголовок карточки
 * @param {React.ReactNode} props.icon - Иконка
 * @param {string} props.iconColor - Цвет иконки и фона (primary, success, warning, error, info)
 * @param {string|number} props.value - Значение
 * @param {string} props.subtitle - Подзаголовок (опционально)
 * @param {number} props.changePercent - Процент изменения (опционально)
 * @param {string} props.timeframe - Временной интервал (опционально, "day", "week", "month")
 * @param {boolean} props.showMoreButton - Показывать кнопку "Ещё" (опционально)
 */
const DashboardCard = ({
  title,
  icon,
  iconColor = 'primary',
  value,
  subtitle,
  changePercent,
  timeframe,
  showMoreButton = false
}) => {
  const getTimeframeText = () => {
    switch (timeframe) {
      case 'day': return 'с вчерашнего дня';
      case 'week': return 'с прошлой недели';
      case 'month': return 'с прошлого месяца';
      default: return '';
    }
  };

  // Определяем цвета на основе iconColor
  const getColorFromType = (type) => {
    const colorTypes = {
      primary: '#2563EB',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
    };
    return colorTypes[type] || colorTypes.primary;
  };

  const color = getColorFromType(iconColor);

  return (
    <Card
      sx={{
        boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.05)',
        borderRadius: 3,
        height: '100%',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.08)',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                backgroundColor: alpha(color, 0.1),
                color: color,
                mr: 2
              }}
            >
              {icon}
            </Avatar>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 0.5, fontWeight: 500 }}>
              {title}
            </Typography>
          </Box>
          
          {showMoreButton && (
            <IconButton
              size="small"
              sx={{ mt: -0.5, mr: -0.5 }}
            >
              <MoreHorizIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
        
        <Box sx={{ pt: 2 }}>
          <Typography variant="h3" component="div" sx={{ fontWeight: 700, mb: 0.5 }}>
            {value}
          </Typography>
          
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              {subtitle}
            </Typography>
          )}
          
          {changePercent !== undefined && (
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              mt: 1,
              color: changePercent >= 0 ? 'success.main' : 'error.main',
            }}>
              {changePercent >= 0 ? (
                <ArrowUpwardIcon fontSize="small" />
              ) : (
                <ArrowDownwardIcon fontSize="small" />
              )}
              <Typography 
                variant="body2" 
                component="span"
                sx={{ fontWeight: 600, ml: 0.5 }}
              >
                {Math.abs(changePercent)}%
              </Typography>
              
              {timeframe && (
                <Typography 
                  variant="body2" 
                  color="text.secondary"
                  sx={{ ml: 0.5 }}
                >
                  {getTimeframeText()}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default DashboardCard; 
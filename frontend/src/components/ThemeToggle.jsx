import React from 'react';
import { IconButton, Tooltip, Paper } from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useApp } from '../context/AppContext';

/**
 * Компонент для переключения между светлой и темной темой
 * @param {Object} props - Свойства компонента
 * @param {string} [props.position="static"] - Позиционирование кнопки (absolute или static)
 * @param {Object} [props.sx] - Дополнительные стили для кнопки
 * @param {boolean} [props.elevated=false] - Добавить фон и тень для кнопки
 * @returns {JSX.Element} Компонент переключателя темы
 */
const ThemeToggle = ({ position = 'static', sx = {}, elevated = false }) => {
  const { darkMode, toggleDarkMode } = useApp();

  const buttonStyles = {
    ...(position === 'absolute' && {
      position: 'absolute',
      top: 16,
      right: 16,
      zIndex: 1100,
    }),
    color: position === 'absolute' ? (darkMode ? '#fff' : '#666') : 'text.primary',
    ...sx,
  };

  // Если нужен эффект приподнятости, заверните кнопку в бумагу
  const button = (
    <IconButton
      onClick={toggleDarkMode}
      color="inherit"
      sx={buttonStyles}
      aria-label={darkMode ? "Включить светлую тему" : "Включить тёмную тему"}
    >
      {darkMode ? <LightModeIcon /> : <DarkModeIcon />}
    </IconButton>
  );

  // Если нужен эффект приподнятости, заверните кнопку в Paper
  if (elevated && position === 'absolute') {
    return (
      <Paper
        elevation={3}
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 1100,
          borderRadius: '50%',
          width: 40,
          height: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: darkMode ? 'rgba(66, 66, 66, 0.5)' : 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(5px)',
        }}
      >
        <Tooltip title={darkMode ? "Включить светлую тему" : "Включить тёмную тему"}>
          <IconButton
            onClick={toggleDarkMode}
            color="inherit"
            size="small"
            sx={{
              color: darkMode ? '#fff' : '#666',
            }}
          >
            {darkMode ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      </Paper>
    );
  }

  return (
    <Tooltip title={darkMode ? "Включить светлую тему" : "Включить тёмную тему"}>
      {button}
    </Tooltip>
  );
};

export default ThemeToggle; 
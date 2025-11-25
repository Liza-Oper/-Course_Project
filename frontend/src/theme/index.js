import { createTheme } from '@mui/material/styles';

// Цветовая палитра из дизайна Figma
const PRIMARY = {
  main: '#2563EB',
  light: '#3B82F6',
  dark: '#1D4ED8',
  contrastText: '#FFFFFF',
};

const SECONDARY = {
  main: '#10B981',
  light: '#34D399',
  dark: '#059669',
  contrastText: '#FFFFFF',
};

const INFO = {
  main: '#3B82F6',
  light: '#60A5FA',
  dark: '#2563EB',
  contrastText: '#FFFFFF',
};

const SUCCESS = {
  main: '#10B981',
  light: '#34D399',
  dark: '#059669',
  contrastText: '#FFFFFF',
};

const WARNING = {
  main: '#F59E0B',
  light: '#FBBF24',
  dark: '#D97706',
  contrastText: '#FFFFFF',
};

const ERROR = {
  main: '#EF4444',
  light: '#F87171',
  dark: '#DC2626',
  contrastText: '#FFFFFF',
};

const GREY = {
  0: '#FFFFFF',
  100: '#F9FAFB',
  200: '#F3F4F6',
  300: '#E5E7EB',
  400: '#D1D5DB',
  500: '#9CA3AF',
  600: '#6B7280',
  700: '#4B5563',
  800: '#374151',
  900: '#1F2937',
};

// Общие настройки для обеих тем
const commonSettings = {
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 700,
    h1: {
      fontWeight: 700,
      fontSize: '2.5rem',
      lineHeight: 1.2,
    },
    h2: {
      fontWeight: 700,
      fontSize: '2rem',
      lineHeight: 1.3,
    },
    h3: {
      fontWeight: 700,
      fontSize: '1.5rem',
      lineHeight: 1.4,
    },
    h4: {
      fontWeight: 700,
      fontSize: '1.25rem',
      lineHeight: 1.4,
    },
    h5: {
      fontWeight: 600,
      fontSize: '1.125rem',
      lineHeight: 1.5,
    },
    h6: {
      fontWeight: 600,
      fontSize: '1rem',
      lineHeight: 1.5,
    },
    subtitle1: {
      fontSize: '1rem',
      lineHeight: 1.5,
      fontWeight: 500,
    },
    subtitle2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
      fontWeight: 500,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.5,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    button: {
      fontSize: '0.875rem',
      textTransform: 'none',
      fontWeight: 600,
    },
    caption: {
      fontSize: '0.75rem',
      lineHeight: 1.5,
    },
    overline: {
      fontSize: '0.75rem',
      textTransform: 'uppercase',
      fontWeight: 700,
      letterSpacing: 1.2,
    },
  },
  shape: {
    borderRadius: 8,
  },
  shadows: [
    'none',
    '0px 1px 2px rgba(0, 0, 0, 0.05)',
    '0px 1px 3px rgba(0, 0, 0, 0.1), 0px 1px 2px rgba(0, 0, 0, 0.06)',
    '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -1px rgba(0, 0, 0, 0.06)',
    '0px 10px 15px -3px rgba(0, 0, 0, 0.1), 0px 4px 6px -2px rgba(0, 0, 0, 0.05)',
    '0px 20px 25px -5px rgba(0, 0, 0, 0.1), 0px 10px 10px -5px rgba(0, 0, 0, 0.04)',
    '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
    ...Array(18).fill('none'), // остальные тени
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '10px 16px',
          boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
          '&:hover': {
            boxShadow: '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -1px rgba(0, 0, 0, 0.06)',
          },
        },
        contained: {
          '&.Mui-disabled': {
            backgroundColor: GREY[300],
            color: GREY[600],
          },
        },
        outlined: {
          borderWidth: '1px',
          '&:hover': {
            borderWidth: '1px',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
};

// Оригинальная тема (светлая)
export const lightTheme = createTheme({
  ...commonSettings,
  palette: {
    mode: 'light',
    common: { black: '#000000', white: '#FFFFFF' },
    primary: PRIMARY,
    secondary: SECONDARY,
    info: INFO,
    success: SUCCESS,
    warning: WARNING,
    error: ERROR,
    grey: GREY,
    divider: GREY[300],
    text: {
      primary: GREY[900],
      secondary: GREY[700],
      disabled: GREY[500],
    },
    background: {
      paper: '#FFFFFF',
      default: '#F9FAFB',
      neutral: GREY[200],
    },
    action: {
      active: GREY[600],
      hover: GREY[100],
      selected: GREY[200],
      disabled: GREY[500],
      disabledBackground: GREY[300],
      focus: GREY[200],
    },
  },
  components: {
    ...commonSettings.components,
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          color: GREY[900],
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1), 0px 1px 2px rgba(0, 0, 0, 0.06)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#FFFFFF',
          borderRight: 'none',
          boxShadow: '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          margin: '4px 8px',
          '&.Mui-selected': {
            backgroundColor: PRIMARY.light + '15', // alpha 15%
            color: PRIMARY.main,
            '& .MuiListItemIcon-root': {
              color: PRIMARY.main,
            },
          },
          '&:hover': {
            backgroundColor: GREY[200],
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          backgroundColor: GREY[100],
        },
      },
    },
  },
});

// Темная тема на основе той же цветовой палитры
export const darkTheme = createTheme({
  ...commonSettings,
  palette: {
    mode: 'dark',
    common: { black: '#000000', white: '#FFFFFF' },
    primary: {
      ...PRIMARY,
      main: PRIMARY.light, // Немного светлее в темной теме для лучшей контрастности
    },
    secondary: {
      ...SECONDARY,
      main: SECONDARY.light, // Немного светлее в темной теме
    },
    info: INFO,
    success: SUCCESS,
    warning: WARNING,
    error: ERROR,
    grey: GREY,
    divider: 'rgba(255, 255, 255, 0.12)',
    text: {
      primary: '#FFFFFF',
      secondary: 'rgba(255, 255, 255, 0.7)',
      disabled: 'rgba(255, 255, 255, 0.5)',
    },
    background: {
      paper: '#1F2937', // GREY[900] из оригинальной палитры
      default: '#111827', // Еще темнее
      neutral: '#374151', // GREY[800]
    },
    action: {
      active: '#FFFFFF',
      hover: 'rgba(255, 255, 255, 0.08)',
      selected: 'rgba(255, 255, 255, 0.16)',
      disabled: 'rgba(255, 255, 255, 0.3)',
      disabledBackground: 'rgba(255, 255, 255, 0.12)',
      focus: 'rgba(255, 255, 255, 0.12)',
    },
  },
  components: {
    ...commonSettings.components,
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1F2937', // GREY[900]
          color: '#FFFFFF',
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.2), 0px 1px 2px rgba(0, 0, 0, 0.12)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#1F2937', // GREY[900]
          borderRight: 'none',
          boxShadow: '0px 4px 6px -1px rgba(0, 0, 0, 0.2), 0px 2px 4px -1px rgba(0, 0, 0, 0.12)',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          margin: '4px 8px',
          '&.Mui-selected': {
            backgroundColor: PRIMARY.main + '40', // alpha 25%
            color: PRIMARY.light,
            '& .MuiListItemIcon-root': {
              color: PRIMARY.light,
            },
          },
          '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          backgroundColor: '#374151', // GREY[800]
        },
      },
    },
  },
});

// Экспортируем оригинальную тему как дефолтную для обратной совместимости
export default lightTheme; 
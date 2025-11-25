// Стили для TextField под тёмную тему
const darkTextFieldStyles = {
  backgroundColor: '#1e2127', // Темнее фон
  color: '#ffffff',
  input: { color: '#ffffff' },
  textarea: { color: '#ffffff' },
  '& .MuiOutlinedInput-root': {
    '& fieldset': {
      borderColor: '#555',
    },
    '&:hover fieldset': {
      borderColor: '#888',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#3f8cd9', // Более яркий синий
    },
    backgroundColor: '#1e2127',
    color: '#ffffff',
  },
  '& .MuiInputLabel-root': {
    color: '#cccccc', // Светлее для лучшей видимости
  },
  // Стили для подсказки и текста внутри поля
  '& .MuiInputBase-input': {
    color: '#ffffff', // Белый текст для лучшей читаемости
  },
  // Стили для текстовой области
  '& .MuiInputBase-inputMultiline': {
    color: '#ffffff',
  },
};

export default darkTextFieldStyles; 
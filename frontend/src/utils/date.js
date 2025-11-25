import { format, isToday } from 'date-fns';
import { ru } from 'date-fns/locale';

export const formatDateTime = (iso) =>
  iso ? format(new Date(iso), 'dd.MM.yyyy HH:mm', { locale: ru }) : '—';

export const formatTime = (iso) =>
  iso ? format(new Date(iso), 'HH:mm', { locale: ru }) : '—';

export const formatDate = (iso) =>
  iso ? format(new Date(iso), 'dd.MM.yyyy', { locale: ru }) : '—'; 
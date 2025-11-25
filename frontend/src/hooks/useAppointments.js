import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import DocAndRegAppointmentService from '../services/for_appointments/DoctorAndRegister';
import PatientAndRegisterAppointmentService from '../services/for_appointments/PatientAndRegister';
import { useApp } from '../context/AppContext';
import { extractBirthDate } from '../utils/patient';

export const useAppointments = (filters = {}) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addNotification } = useApp();

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const params = { ...filters, detailed: true };
      
      const appointmentsData = await DocAndRegAppointmentService.getAllAppointments(params);
      
      // Обрабатываем полученные данные
      let appointmentsList = Array.isArray(appointmentsData) 
        ? appointmentsData 
        : (appointmentsData?.results || []);
      
      // Если записи получены успешно, запрашиваем данные для каждой записи
      if (appointmentsList.length > 0) {
        // Запрашиваем детальную информацию о пациентах
        const patientIds = new Set(appointmentsList.map(app => app.patient));
        
        // Получаем информацию о пациентах
        const patientsMap = {};
        const patientPromises = [...patientIds].map(async (patientId) => {
          if (!patientId) return;
          try {
            const patientData = await DocAndRegAppointmentService.getPatientById(patientId);
            
            // Ищем поле даты рождения с разными возможными именами
            let birthDate = extractBirthDate(patientData);
            
            patientsMap[patientId] = {
              ...patientData,
              patient_dob: birthDate
            };
          } catch (error) {
            console.error(`Ошибка получения данных пациента ${patientId}:`, error);
          }
        });
        
        // Ждем завершения всех запросов данных пациентов
        await Promise.all(patientPromises);
        
        // Обогащаем записи данными пациентов
        appointmentsList = appointmentsList.map(appointment => {
          const patientData = patientsMap[appointment.patient];
          if (patientData) {
            return {
              ...appointment,
              patient_dob: patientData.patient_dob || appointment.patient_dob,
              patient_phone: appointment.patient_phone || patientData.phone_number || patientData.phone,
              patient_email: appointment.patient_email || patientData.email
            };
          }
          return appointment;
        });
        
        // Запрашиваем детальную информацию для каждой записи, если всё ещё не хватает данных
        if (appointmentsList.some(app => !app.doctor_department || !app.patient_dob)) {
          const appointmentsWithDetails = await Promise.all(
            appointmentsList.map(async (appointment) => {
              try {
                const detailedAppointment = await DocAndRegAppointmentService.getAppointmentDetails(appointment.appointment_id);
                
                return { 
                  ...appointment, 
                  ...detailedAppointment,
                  patient_dob: detailedAppointment.patient_dob || appointment.patient_dob 
                };
              } catch (error) {
                console.error(`Ошибка получения деталей для записи ${appointment.appointment_id}:`, error);
                return appointment;
              }
            })
          );
          appointmentsList = appointmentsWithDetails;
        }
      }
      
      setAppointments(appointmentsList);
      setError(null);
    } catch (err) {
      console.error('Ошибка загрузки записей:', err);
      setError('Не удалось загрузить список записей');
    } finally {
      setLoading(false);
    }
  }, [filters, addNotification]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Функция подтверждения записи
  const confirmAppointment = async (appointmentId) => {
    try {
      await DocAndRegAppointmentService.confirmAppointment(appointmentId);
      
      // Обновляем список записей
      const updatedAppointments = appointments.map(appointment => 
        appointment.appointment_id === appointmentId
          ? { ...appointment, status: 'attended' }
          : appointment
      );
      
      setAppointments(updatedAppointments);
      addNotification('Запись успешно подтверждена', 'success');
      return true;
    } catch (error) {
      console.error('Ошибка подтверждения записи:', error);
      addNotification('Не удалось подтвердить запись', 'error');
      return false;
    }
  };

  // Отмена записи
  const cancelAppointment = async (appointmentId, reason) => {
    try {
      await DocAndRegAppointmentService.cancelAppointment(
        appointmentId, 
        { reason }
      );
      
      // Обновляем список записей
      const updatedAppointments = appointments.map(appointment => 
        appointment.appointment_id === appointmentId
          ? { ...appointment, status: 'cancelled', cancellation_reason: reason }
          : appointment
      );
      
      setAppointments(updatedAppointments);
      addNotification('Запись успешно отменена', 'success');
      return true;
    } catch (error) {
      console.error('Ошибка отмены записи:', error);
      addNotification('Не удалось отменить запись', 'error');
      return false;
    }
  };

  // Перенос записи
  const rescheduleAppointment = async (appointmentId, newDateTime) => {
    try {
      await DocAndRegAppointmentService.updateAppointment(
        appointmentId, 
        { appointment_time: newDateTime }
      );
      
      // Обновляем список записей
      const updatedAppointments = appointments.map(appointment => 
        appointment.appointment_id === appointmentId
          ? { ...appointment, appointment_time: newDateTime }
          : appointment
      );
      
      setAppointments(updatedAppointments);
      addNotification('Запись успешно перенесена', 'success');
      return true;
    } catch (error) {
      console.error('Ошибка переноса записи:', error);
      addNotification('Не удалось перенести запись', 'error');
      return false;
    }
  };

  // Редактирование записи
  const updateAppointment = async (appointmentId, updates) => {
    try {
      await DocAndRegAppointmentService.updateAppointment(appointmentId, updates);
      
      // Обновляем список записей
      const updatedAppointments = appointments.map(appointment => 
        appointment.appointment_id === appointmentId
          ? { ...appointment, ...updates }
          : appointment
      );
      
      setAppointments(updatedAppointments);
      addNotification('Приём успешно отредактирован', 'success');
      return true;
    } catch (error) {
      console.error('Ошибка редактирования приёма:', error);
      addNotification('Не удалось отредактировать приём', 'error');
      return false;
    }
  };

  return {
    appointments,
    loading,
    error,
    refetch: fetchAppointments,
    confirmAppointment,
    cancelAppointment,
    rescheduleAppointment,
    updateAppointment
  };
};

// Получение доступных слотов для переноса записи
export const useAvailableSlots = (doctorId, date) => {
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAvailableSlots = useCallback(async (docId, selectedDate) => {
    if (!docId || !selectedDate) {
      setAvailableSlots([]);
      return;
    }
    
    try {
      setLoading(true);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const slotsData = await PatientAndRegisterAppointmentService.getAvailableSlots(docId, formattedDate);
      
      // Приводим к единому формату: у каждого слота есть start (HH:mm) и fullDateTime
      const slotsRaw = Array.isArray(slotsData) ? slotsData : (slotsData.results || []);
      const slots = slotsRaw.map(slot => ({
        ...slot,
        start: slot.start || (slot.time ? slot.time.slice(0,5) : undefined),
        fullDateTime: slot.fullDateTime 
          || ((slot.date || formattedDate) && slot.time ? `${slot.date || formattedDate}T${slot.time}` : undefined)
      }));
      
      setAvailableSlots(slots);
      setError(null);
    } catch (error) {
      console.error('Ошибка получения доступных слотов:', error);
      setError('Не удалось загрузить доступные слоты');
      setAvailableSlots([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (doctorId && date) {
      fetchAvailableSlots(doctorId, date);
    }
  }, [doctorId, date, fetchAvailableSlots]);

  return {
    availableSlots,
    loading,
    error,
    refetch: fetchAvailableSlots
  };
}; 
import { useState, useEffect, useCallback } from 'react';
import AllAppointmentService from '../services/for_appointments/All_Roles';
import { useApp } from '../context/AppContext';

export const useDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addNotification } = useApp();

  const fetchDoctors = useCallback(async () => {
    try {
      setLoading(true);
      const doctorsData = await AllAppointmentService.getDoctors();
      const doctorsList = Array.isArray(doctorsData) ? doctorsData : (doctorsData?.results || []);
      setDoctors(doctorsList);
      setError(null);
    } catch (error) {
      console.error('Ошибка загрузки списка врачей:', error);
      setError('Не удалось загрузить список врачей');
      addNotification?.('Не удалось загрузить список врачей', 'error');
    } finally {
      setLoading(false);
    }
  }, [addNotification]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  return {
    doctors,
    loading,
    error,
    refetch: fetchDoctors,
    getDoctorInfo: (appointment) => {
      let name = '';
      let specialty = '';
      let department = '';
      
      // 1. Пробуем взять из appointment
      if (appointment?.doctor_last_name || appointment?.doctor_first_name) {
        name = `${appointment.doctor_last_name || ''} ${appointment.doctor_first_name || ''} ${appointment.doctor_patronymic || ''}`.replace(/\s+/g, ' ').trim();
        specialty = appointment.doctor_specialty || appointment.doctor_specialization || '';
        department = appointment.doctor_department || '';
      }
      
      // 2. Если не нашли, ищем в doctors
      if (!name || name === '' || name === '—') {
        const doc = doctors.find(
          d => String(d.user_id) === String(appointment?.doctor) || 
               String(d.doctor_id) === String(appointment?.doctor)
        );
        if (doc) {
          name = doc.full_name || `${doc.last_name || ''} ${doc.first_name || ''} ${doc.patronymic || ''}`.replace(/\s+/g, ' ').trim();
          specialty = doc.specialty || doc.specialization_name || doc.doctor_specialty || doc.doctor_specialization || '';
          department = doc.department_name || doc.department || '';
        }
      }
      
      if (!name || name === '') name = '—';
      if (!specialty || specialty === '') specialty = '—';
      if (!department || department === '') department = '—';
      
      return { name, specialty, department };
    },
    getSpecialtyByDoctorId: (doctorId) => {
      const doc = doctors.find(
        d => String(d.user_id ?? d.doctor_id) === String(doctorId)
      );
      return (
        doc?.specialty ||
        doc?.specialization_name ||
        doc?.doctor_specialty ||
        doc?.doctor_specialization ||
        ''
      );
    },
    getDoctorsBySpecialty: (specialty) => {
      if (!specialty) return [];
      const norm = (s) => (s || '').trim().toLowerCase();
      return doctors.filter((doc) => {
        const specs = [
          doc.specialty,
          doc.specialization_name,
          doc.doctor_specialty,
          doc.doctor_specialization,
        ].map(norm);
        return specs.includes(norm(specialty));
      });
    },
    getDoctorId: (appointment) => {
      if (appointment?.doctor_id) return appointment.doctor_id;
      if (appointment?.doctor) return appointment.doctor;
      const found = doctors.find(
        d =>
          String(d.user_id) === String(appointment?.doctor) ||
          String(d.doctor_id) === String(appointment?.doctor)
      );
      return found?.doctor_id ?? '';
    }
  };
}; 
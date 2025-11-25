import React, { useState, useEffect, useCallback } from 'react';
import { Button, Form, Container, Alert, Row, Col, Card } from 'react-bootstrap';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import PatientAndRegisterAppointmentService from '../../services/for_appointments/PatientAndRegister';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import './AppointmentForm.css';

const AppointmentForm = () => {
  const { currentUser, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    doctor: '',
    department: '',
    date: new Date(),
    time: '',
    reason: '',
  });
  
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [availableTimes, setAvailableTimes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  
  // Получаем список отделений
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const deptList = await AllAppointmentService.getDepartments();
        setDepartments(deptList);
      } catch (err) {
        console.error('Ошибка загрузки отделений:', err);
        setError('Не удалось загрузить список отделений');
      }
    };
    
    fetchDepartments();
  }, []);
  
  // Получаем список врачей когда отделение выбрано
  useEffect(() => {
    const fetchDoctors = async () => {
      if (!formData.department) return;
      
      try {
        const doctorsList = await AllAppointmentService.getDoctorsByDepartment(formData.department, { detailed: true });
        setDoctors(doctorsList);
      } catch (err) {
        console.error('Ошибка загрузки врачей:', err);
        setError('Не удалось загрузить список врачей');
      }
    };
    
    fetchDoctors();
  }, [formData.department]);
  
  // Получаем доступное время когда врач и дата выбраны
  useEffect(() => {
    const fetchAvailableTimes = async () => {
      if (!formData.doctor || !formData.date) return;
      
      try {
        const formattedDate = formData.date.toISOString().split('T')[0];
        const timeSlots = await AllAppointmentService.getAvailableTimes(formData.doctor, formattedDate);
        setAvailableTimes(timeSlots);
      } catch (err) {
        console.error('Ошибка загрузки доступного времени:', err);
        setError('Не удалось загрузить доступное время');
      }
    };
    
    fetchAvailableTimes();
  }, [formData.doctor, formData.date]);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));
  };
  
  const handleDateChange = (date) => {
    setFormData(prevData => ({
      ...prevData,
      date,
      time: '' // Сбрасываем время при смене даты
    }));
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // Проверка на авторизацию
      if (!currentUser) {
        navigate('/login', { state: { from: '/appointments/new' } });
        return;
      }
      
      // Форматируем данные для API
      const appointmentData = {
        doctor_id: formData.doctor,
        appointment_date: formData.date.toISOString().split('T')[0],
        appointment_time: formData.time,
        reason: formData.reason
      };
      
      // Отправляем запрос
      await PatientAndRegisterAppointmentService.createAppointment(appointmentData);
      
      setSuccess(true);
      // Сбрасываем форму
      setFormData({
        doctor: '',
        department: '',
        date: new Date(),
        time: '',
        reason: '',
      });
      
      // Перенаправляем на страницу с записями
      setTimeout(() => {
        navigate('/appointments');
      }, 2000);
      
    } catch (err) {
      console.error('Ошибка создания записи:', err);
      
      if (err.response) {
        setError(err.response.data.detail || 'Произошла ошибка при создании записи');
      } else {
        setError('Сервер недоступен. Пожалуйста, попробуйте позже.');
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Проверка, может ли пользователь выбрать дату (блокируем прошедшие даты и выходные)
  const isWeekday = (date) => {
    const day = date.getDay();
    return day !== 0 && day !== 6; // 0 = воскресенье, 6 = суббота
  };
  
  if (authLoading) {
    return <div className="text-center my-5">Загрузка...</div>;
  }
  
  return (
    <Container className="my-5">
      <Row className="justify-content-center">
        <Col md={8}>
          <Card className="shadow">
            <Card.Header as="h4" className="text-center bg-primary text-white">
              Запись на прием
            </Card.Header>
            <Card.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">Запись успешно создана! Перенаправление...</Alert>}
              
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Отделение</Form.Label>
                  <Form.Select 
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Выберите отделение</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Врач</Form.Label>
                  <Form.Select 
                    name="doctor"
                    value={formData.doctor}
                    onChange={handleChange}
                    disabled={!formData.department}
                    required
                  >
                    <option value="">Выберите врача</option>
                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.full_name} - {doctor.specialization_name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Дата</Form.Label>
                  <DatePicker
                    selected={formData.date}
                    onChange={handleDateChange}
                    minDate={new Date()}
                    filterDate={isWeekday}
                    className="form-control"
                    dateFormat="dd.MM.yyyy"
                    required
                  />
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Время</Form.Label>
                  <Form.Select 
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    disabled={!formData.doctor || !formData.date}
                    required
                  >
                    <option value="">Выберите время</option>
                    {availableTimes.map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Причина обращения</Form.Label>
                  <Form.Control
                    as="textarea"
                    name="reason"
                    value={formData.reason}
                    onChange={handleChange}
                    rows={3}
                    required
                  />
                </Form.Group>
                
                <div className="d-grid gap-2">
                  <Button 
                    variant="primary" 
                    type="submit" 
                    disabled={loading || !formData.doctor || !formData.time}
                  >
                    {loading ? 'Обработка...' : 'Записаться на прием'}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AppointmentForm; 
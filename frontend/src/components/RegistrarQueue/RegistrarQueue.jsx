import React, { useState, useMemo } from 'react';
import {
  Container,
  Typography,
  Box,
  CircularProgress,
  Button,
  Alert,
  Tabs,
  Tab
} from '@mui/material';
import { format } from 'date-fns';
import DateRangeIcon from '@mui/icons-material/DateRange';
import GroupIcon from '@mui/icons-material/Group';
import ScheduleIcon from '@mui/icons-material/Schedule';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
pdfMake.vfs = pdfFonts.vfs;
import { useAuth } from '../../context/AuthContext';

// Импортируем компоненты
import AppointmentFilters from './AppointmentFilters';
import AppointmentTable from './AppointmentTable';
import SummaryCard from './SummaryCard';
import CancelDialog from './dialogs/CancelDialog';
import EditDialog from './dialogs/EditDialog';
import DetailsDialog from './dialogs/DetailsDialog';

// Импортируем хуки
import { useAppointments } from '../../hooks/useAppointments';
import { useDoctors } from '../../hooks/useDoctors';

const RegistrarQueue = () => {
  const navigate = useNavigate();
  const { addNotification } = useApp();
  const { currentUser } = useAuth();
  
  // Состояния вкладок и фильтров
  const [activeTab, setActiveTab] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDoctor, setSelectedDoctor] = useState('');
  
  // Состояния для диалогов
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  
  // Состояния сортировки и пагинации
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('appointment_time');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Получаем данные о врачах
  const { 
    doctors, 
    loading: doctorsLoading, 
    error: doctorsError,
    getDoctorInfo,
    getSpecialtyByDoctorId,
    getDoctorsBySpecialty,
    getDoctorId
  } = useDoctors();

  // Формируем параметры фильтров для запроса записей
  const filters = useMemo(() => {
    const params = {};
    
    // Параметры фильтрации в зависимости от активной вкладки
    if (activeTab === 0) { // Сегодняшние записи
      params.date = format(selectedDate, 'yyyy-MM-dd');
      params.status = 'scheduled,attended';
    } else if (activeTab === 1) { // Ожидающие записи
      params.status = 'pending';
    } else if (activeTab === 2) { // Отмененные записи
      params.status = 'cancelled';
    }
    
    // Применяем фильтр по врачу, если выбран
    if (selectedDoctor) {
      params.doctor_id = selectedDoctor;
    }
    
    return params;
  }, [activeTab, selectedDate, selectedDoctor]);

  // Получаем данные о записях
  const { 
    appointments, 
    loading: appointmentsLoading, 
    error: appointmentsError,
    cancelAppointment,
    updateAppointment
  } = useAppointments(filters);

  // Обработчик смены вкладки
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setPage(0); // Сбрасываем пагинацию при смене вкладки
  };

  // Обработчик изменения фильтра по врачу
  const handleDoctorChange = (event) => {
    setSelectedDoctor(event.target.value);
    setPage(0); // Сбрасываем пагинацию при изменении фильтра
  };

  // Переход к расписанию для создания новой записи
  const handleGoToAppointmentSchedule = () => {
    navigate('/appointment-schedule');
  };

  // Переход к информации о пациенте
  const handleViewPatient = (patientId) => {
    navigate(`/patient/${patientId}`);
  };

  // Открытие диалога с подробной информацией
  const handleOpenDetailsDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setDetailsDialogOpen(true);
  };

  // Открытие диалога редактирования приёма
  const handleOpenEditDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleDialogOpen(true);
  };

  // Открытие диалога отмены записи
  const handleOpenCancelDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setCancelDialogOpen(true);
  };

  // Закрытие диалогов
  const handleCloseDialogs = () => {
    setCancelDialogOpen(false);
    setRescheduleDialogOpen(false);
    setDetailsDialogOpen(false);
    setSelectedAppointment(null);
  };

  // Отмена записи
  const handleCancelAppointment = async (appointmentId, reason) => {
    const success = await cancelAppointment(appointmentId, reason);
    if (success) {
      handleCloseDialogs();
    }
  };

  // Редактирование записи
  const handleUpdateAppointment = async (appointmentId, updates) => {
    const success = await updateAppointment(appointmentId, updates);
    if (success) {
      handleCloseDialogs();
    }
  };

  // Обработчики сортировки и пагинации
  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Проверяем загрузку и ошибки
  const isLoading = doctorsLoading || appointmentsLoading;
  const error = doctorsError || appointmentsError;

  // Формирование PDF для одной записи
  const handleSavePdf = (appointment) => {
    
    // Получение ФИО врача и специальности
    const { name: doctorName, specialty: doctorSpecialty } = getDoctorInfo(appointment);
    // ФИО пациента
    const patientFio = `${appointment.patient_last_name} ${appointment.patient_first_name} ${appointment.patient_patronymic || ''}`;
    // ФИО регистратора
    const registrarName = (currentUser?.last_name || '') + ' ' + (currentUser?.first_name || '') + (currentUser?.patronymic ? ' ' + currentUser.patronymic : '');
    // Дата рождения
    const birthDate = appointment.patient_birth_date ? new Date(appointment.patient_birth_date).toLocaleDateString('ru-RU') : '';
    // Пол
    const gender = appointment.patient_gender === 'male' ? 'Мужской' : appointment.patient_gender === 'female' ? 'Женский' : '';
    // Телефон
    const phone = appointment.patient_phone || '';
    // Дата и время приёма
    const dt = new Date(appointment.appointment_time);
    const dateStr = dt.toLocaleDateString('ru-RU');
    const timeStr = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    // Тип приёма
    const appointmentType = appointment.appointment_type_name || '';
    // Причина
    const reason = appointment.reason || '';
    // Департамент и спец.
    const department = appointment.doctor_department_name  || '';
    // Табличные данные
    const data = [
      ['Пациент', patientFio],
      ['Дата рождения', birthDate],
      ['Пол', gender],
      ['Телефон', phone],
      ['Врач', doctorName],
      ['Департамент', department],
      ['Специальность', doctorSpecialty],
      ['Тип приёма', appointmentType],
      ['Причина приёма', reason],
      ['Дата приёма', dateStr],
      ['Время приёма', timeStr],
    ];
    const body = [
      [
        { text: 'Поле', style: 'tableHeader', alignment: 'center', fillColor: '#1565c0', color: 'white', margin: [0, 4, 0, 4] },
        { text: 'Значение', style: 'tableHeader', alignment: 'center', fillColor: '#1565c0', color: 'white', margin: [0, 4, 0, 4] }
      ],
      ...data.map((row, idx) => [
        {
          text: row[0],
          alignment: 'left',
          bold: idx === 0 || idx === 4,
          fillColor: idx % 2 === 0 ? '#e3f2fd' : '#ffffff',
          margin: [0, 4, 0, 4]
        },
        {
          text: row[1],
          alignment: 'left',
          bold: idx === 0 || idx === 4,
          fillColor: idx % 2 === 0 ? '#e3f2fd' : '#ffffff',
          margin: [0, 4, 0, 4]
        }
      ])
    ];
    const docDefinition = {
      content: [
        { text: 'Детали записи на приём', style: 'header', margin: [0, 0, 0, 12], alignment: 'center', color: '#1565c0' },
        {
          table: {
            headerRows: 1,
            widths: ['35%', '65%'],
            body: body
          },
          layout: {
            fillColor: function (rowIndex, node, columnIndex) {
              if (rowIndex === 0) return '#1565c0';
              return (rowIndex % 2 === 1) ? '#e3f2fd' : '#ffffff';
            },
            hLineWidth: function () { return 1; },
            vLineWidth: function () { return 1; },
            hLineColor: function () { return '#90caf9'; },
            vLineColor: function () { return '#90caf9'; },
            paddingLeft: function () { return 8; },
            paddingRight: function () { return 8; },
            paddingTop: function () { return 6; },
            paddingBottom: function () { return 6; }
          }
        },
        {
          columns: [
            { width: '*', text: '' },
            {
              width: 'auto',
              stack: [
                { text: 'Регистратор ____________________________', margin: [0, 30, 0, 0], fontSize: 13 },
                { text: registrarName, alignment: 'center', italics: true, margin: [0, 4, 0, 0], fontSize: 12 }
              ]
            }
          ]
        }
      ],
      styles: {
        header: {
          fontSize: 18,
          bold: true
        },
        tableHeader: {
          bold: true,
          fontSize: 14,
          color: 'white',
          alignment: 'center',
          fillColor: '#1565c0'
        }
      },
      defaultStyle: {
        font: 'Roboto',
        fontSize: 12
      }
    };
    pdfMake.createPdf(docDefinition).download('appointment.pdf');
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Управление записями пациентов</Typography>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleGoToAppointmentSchedule}
          startIcon={<DateRangeIcon />}
        >
          Просмотр расписания
        </Button>
      </Box>

      {/* Вкладки */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Приемы на сегодня" icon={<GroupIcon />} iconPosition="start" />
          <Tab label="Ожидающие подтверждения" icon={<ScheduleIcon />} iconPosition="start" />
          <Tab label="Отмененные" icon={<EventBusyIcon />} iconPosition="start" />
          <Tab label="Все записи" icon={<GroupIcon />} iconPosition="start" />
        </Tabs>
      </Box>

      {/* Фильтры */}
      <AppointmentFilters
        activeTab={activeTab}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        selectedDoctor={selectedDoctor}
        onDoctorChange={handleDoctorChange}
        doctors={doctors}
      />

      {/* Карточка с итогами по записям */}
      {activeTab === 0 && (
        <SummaryCard 
          appointments={appointments} 
          selectedDate={selectedDate}
        />
      )}

      {/* Таблица записей */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <AppointmentTable
          appointments={appointments}
          activeTab={activeTab}
          getDoctorInfo={getDoctorInfo}
          onViewPatient={handleViewPatient}
          onEditAppointment={handleOpenEditDialog}
          onDetailsClick={handleOpenDetailsDialog}
          order={order}
          orderBy={orderBy}
          page={page}
          rowsPerPage={rowsPerPage}
          onRequestSort={handleRequestSort}
          onChangePage={handleChangePage}
          onChangeRowsPerPage={handleChangeRowsPerPage}
          onSavePdf={handleSavePdf}
        />
      )}

      {/* Диалоги */}
      <CancelDialog
        open={cancelDialogOpen}
        appointment={selectedAppointment}
        onClose={handleCloseDialogs}
        onSubmit={handleCancelAppointment}
      />
      
      <EditDialog
        open={rescheduleDialogOpen}
        appointment={selectedAppointment}
        doctors={doctors}
        getSpecialtyByDoctorId={getSpecialtyByDoctorId}
        getDoctorsBySpecialty={getDoctorsBySpecialty}
        getDoctorInfo={getDoctorInfo}
        onClose={handleCloseDialogs}
        onSubmit={handleUpdateAppointment}
      />
      
      <DetailsDialog
        open={detailsDialogOpen}
        appointment={selectedAppointment}
        getDoctorInfo={getDoctorInfo}
        onClose={handleCloseDialogs}
      />
    </Container>
  );
};

export default RegistrarQueue; 
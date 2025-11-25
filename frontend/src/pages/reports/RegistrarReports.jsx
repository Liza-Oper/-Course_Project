import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Box,
  Grid,
  CircularProgress,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Card,
  CardContent,
  Tabs,
  Tab,
  Alert,
  Divider
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, differenceInDays } from 'date-fns';
import { ru } from 'date-fns/locale';
import BarChartIcon from '@mui/icons-material/BarChart';
import PieChartIcon from '@mui/icons-material/PieChart';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import { useApp } from '../../context/AppContext';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
pdfMake.vfs = pdfFonts.vfs;

// Создаем компонент для генерации отчетов
const RegistrarReports = () => {
  const { addNotification } = useApp();
  
  // Состояния вкладок
  const [activeTab, setActiveTab] = useState(0);
  
  // Состояния фильтрации
  const [reportType, setReportType] = useState('doctor_workload'); // doctor_workload, appointment_stats
  const [dateRange, setDateRange] = useState('week'); // day, week, month, custom
  const [startDate, setStartDate] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [endDate, setEndDate] = useState(endOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedDoctor, setSelectedDoctor] = useState('');
  
  // Состояния данных
  const [doctors, setDoctors] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Список врачей и обследований для справки 086/у
  const med086uList = [
    { name: 'Терапевт', note: 'Оформляет справку' },
    { name: 'Хирург' },
    { name: 'Офтальмолог' },
    { name: 'Оториноларинголог (ЛОР)' },
    { name: 'Невролог' },
    { name: 'Психиатр' },
    { name: 'Дерматовенеролог' },
    { name: 'Стоматолог' },
    { name: 'Флюорография (рентгенолог)' },
    { name: 'Анализы (кровь, моча)', note: 'Лаборатория' },
  ];
  
  // Состояния для формы справки 086/у
  const [medFormData, setMedFormData] = useState({
    fio: '',
    birthDate: '',
    studyPlace: '',
    address: '',
    registration: '',
  });
  
  // Загрузка списка врачей
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const doctorsData = await AllAppointmentService.getDoctors();
        const doctorsList = Array.isArray(doctorsData) ? doctorsData : (doctorsData?.results || []);
        setDoctors(doctorsList);
      } catch (error) {
        console.error('Ошибка загрузки списка врачей:', error);
        addNotification('Не удалось загрузить список врачей', 'error');
      }
    };
    
    fetchDoctors();
  }, [addNotification]);
  
  // Установка периода отчета при изменении типа периода
  useEffect(() => {
    const today = new Date();
    
    switch (dateRange) {
      case 'day':
        setStartDate(today);
        setEndDate(today);
        break;
      case 'week':
        setStartDate(startOfWeek(today, { weekStartsOn: 1 }));
        setEndDate(endOfWeek(today, { weekStartsOn: 1 }));
        break;
      case 'month':
        setStartDate(startOfMonth(today));
        setEndDate(endOfMonth(today));
        break;
      case 'custom':
        // Не меняем даты для пользовательского выбора
        break;
      default:
        break;
    }
  }, [dateRange]);
  
  // Обработчик смены вкладки
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    
    // Сбрасываем состояние отчета при смене вкладки
    setReportData(null);
    
    // Устанавливаем тип отчета в зависимости от активной вкладки
    if (newValue === 0) {
      setReportType('doctor_workload');
    } else if (newValue === 1) {
      setReportType('appointment_stats');
    }
  };
  
  // Обработчики изменения фильтров
  const handleReportTypeChange = (event) => {
    setReportType(event.target.value);
    setReportData(null); // Сбрасываем данные отчета при изменении типа
  };
  
  const handleDateRangeChange = (event) => {
    setDateRange(event.target.value);
  };
  
  const handleDoctorChange = (event) => {
    setSelectedDoctor(event.target.value);
  };
  
  // Генерация отчета
  const generateReport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        date_start: format(startDate, 'yyyy-MM-dd'),
        date_end: format(endDate, 'yyyy-MM-dd')
      };
      
      if (selectedDoctor) {
        params.doctor_id = selectedDoctor;
      }
      
      let data;
      
      if (reportType === 'doctor_workload') {
        // Отчет по нагрузке врачей
        const appointments = await DocAndRegAppointmentService.getAllAppointments(params);
        const appointmentsList = Array.isArray(appointments) ? appointments : (appointments?.results || []);
        
        // Группировка и подсчет записей по врачам
        const workloadByDoctor = {};
        
        appointmentsList.forEach(appointment => {
          console.log("Лог", appointment);
          const doctorId = appointment.doctor;
          const doctorName = `${appointment.doctor_details.last_name} ${appointment.doctor_details.first_name} ${appointment.doctor_details.patronymic || ''}`;
          
          if (!workloadByDoctor[doctorId]) {
            workloadByDoctor[doctorId] = {
              doctorId,
              doctorName,
              specialty: appointment.doctor_details.specialization || '—',
              total: 0,
              attended: 0,
              cancelled: 0,
              scheduled: 0,
              pending: 0
            };
          }
          
          workloadByDoctor[doctorId].total += 1;
          
          switch (appointment.status) {
            case 'attended':
              workloadByDoctor[doctorId].attended += 1;
              break;
            case 'cancelled':
              workloadByDoctor[doctorId].cancelled += 1;
              break;
            case 'scheduled':
              workloadByDoctor[doctorId].scheduled += 1;
              break;
            case 'pending':
              workloadByDoctor[doctorId].pending += 1;
              break;
            default:
              break;
          }
        });
        
        data = {
          type: 'doctor_workload',
          startDate,
          endDate,
          results: Object.values(workloadByDoctor)
        };
      } else if (reportType === 'appointment_stats') {
        // Отчет по статистике записей
        const appointments = await DocAndRegAppointmentService.getAllAppointments(params);
        const appointmentsList = Array.isArray(appointments) ? appointments : (appointments?.results || []);
        
        // Группировка записей по дням
        const appointmentsByDay = {};
        const appointmentsByStatus = {
          attended: 0,
          cancelled: 0,
          scheduled: 0,
          pending: 0
        };
        
        appointmentsList.forEach(appointment => {
          const appointmentDate = format(new Date(appointment.appointment_time), 'yyyy-MM-dd');
          
          if (!appointmentsByDay[appointmentDate]) {
            appointmentsByDay[appointmentDate] = {
              date: appointmentDate,
              total: 0,
              attended: 0,
              cancelled: 0,
              scheduled: 0,
              pending: 0
            };
          }
          
          appointmentsByDay[appointmentDate].total += 1;
          
          switch (appointment.status) {
            case 'attended':
              appointmentsByDay[appointmentDate].attended += 1;
              appointmentsByStatus.attended += 1;
              break;
            case 'cancelled':
              appointmentsByDay[appointmentDate].cancelled += 1;
              appointmentsByStatus.cancelled += 1;
              break;
            case 'scheduled':
              appointmentsByDay[appointmentDate].scheduled += 1;
              appointmentsByStatus.scheduled += 1;
              break;
            case 'pending':
              appointmentsByDay[appointmentDate].pending += 1;
              appointmentsByStatus.pending += 1;
              break;
            default:
              break;
          }
        });
        
        data = {
          type: 'appointment_stats',
          startDate,
          endDate,
          totalAppointments: appointmentsList.length,
          byStatus: appointmentsByStatus,
          byDay: Object.values(appointmentsByDay).sort((a, b) => new Date(a.date) - new Date(b.date))
        };
      }
      
      setReportData(data);
    } catch (error) {
      console.error('Ошибка генерации отчета:', error);
      setError('Не удалось сгенерировать отчет. Попробуйте еще раз.');
      addNotification('Не удалось сгенерировать отчет', 'error');
    } finally {
      setLoading(false);
    }
  };
  
  // Экспорт отчета в CSV
  const exportToCsv = () => {
    if (!reportData) return;
    
    try {
      let csvContent = '';
      
      if (reportData.type === 'doctor_workload') {
        // Заголовок
        csvContent = 'Врач;Специальность;Всего записей;Завершено;Отменено;Запланировано;Ожидает подтверждения\n';
        
        // Данные
        reportData.results.forEach(row => {
          csvContent += `${row.doctorName};${row.specialty};${row.total};${row.attended};${row.cancelled};${row.scheduled};${row.pending}\n`;
        });
      } else if (reportData.type === 'appointment_stats') {
        // Заголовок
        csvContent = 'Дата;Всего записей;Завершено;Отменено;Запланировано;Ожидает подтверждения\n';
        
        // Данные
        reportData.byDay.forEach(row => {
          const date = format(new Date(row.date), 'dd.MM.yyyy');
          csvContent += `${date};${row.total};${row.attended};${row.cancelled};${row.scheduled};${row.pending}\n`;
        });
      }
      
      // Добавляем BOM для поддержки русских символов
      const fileName = `${reportData.type}_${format(reportData.startDate, 'yyyyMMdd')}_${format(reportData.endDate, 'yyyyMMdd')}.csv`;
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      addNotification('Отчет успешно экспортирован', 'success');
    } catch (error) {
      console.error('Ошибка экспорта отчета:', error);
      addNotification('Не удалось экспортировать отчет', 'error');
    }
  };
  
  // Экспорт медсправки в CSV
  const exportMedFormToCsv = () => {
    if (!med086uList || med086uList.length === 0) return;
    try {
      let csvContent = 'Врач/Обследование;Примечание\n';
      med086uList.forEach((item) => {
        csvContent += `${item.name};${item.note || ''}\n`;
      });
      const fileName = `med_form_086u_${format(new Date(), 'yyyyMMdd')}.csv`;
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addNotification('Список для справки 086/у успешно экспортирован', 'success');
    } catch (error) {
      console.error('Ошибка экспорта списка врачей:', error);
      addNotification('Не удалось экспортировать список врачей', 'error');
    }
  };
  
  // Расчет статистики для краткого обзора
  const calculateSummary = () => {
    if (!reportData) return null;
    
    if (reportData.type === 'doctor_workload') {
      const totalDoctors = reportData.results.length;
      const totalAppointments = reportData.results.reduce((sum, doctor) => sum + doctor.total, 0);
      const attendedAppointments = reportData.results.reduce((sum, doctor) => sum + doctor.attended, 0);
      const cancelledAppointments = reportData.results.reduce((sum, doctor) => sum + doctor.cancelled, 0);
      
      const avgAppointmentsPerDoctor = totalDoctors ? Math.round(totalAppointments / totalDoctors * 10) / 10 : 0;
      
      return {
        totalDoctors,
        totalAppointments,
        attendedAppointments,
        cancelledAppointments,
        avgAppointmentsPerDoctor
      };
    } else if (reportData.type === 'appointment_stats') {
      const totalDays = differenceInDays(endDate, startDate) + 1; 
      const totalAppointments = reportData.totalAppointments;
      const attendedAppointments = reportData.byStatus.attended;
      const cancelledAppointments = reportData.byStatus.cancelled;
      
      const avgAppointmentsPerDay = totalDays ? Math.round(totalAppointments / totalDays * 10) / 10 : 0;
      const completionRate = totalAppointments ? Math.round(attendedAppointments / totalAppointments * 100) : 0;
      const cancellationRate = totalAppointments ? Math.round(cancelledAppointments / totalAppointments * 100) : 0;
      
      return {
        totalDays,
        totalAppointments,
        attendedAppointments,
        cancelledAppointments,
        avgAppointmentsPerDay,
        completionRate,
        cancellationRate
      };
    }
    
    return null;
  };
  
  const summary = reportData ? calculateSummary() : null;
  
  const handleMedFormChange = (e) => {
    setMedFormData({ ...medFormData, [e.target.name]: e.target.value });
  };
  
  // Генерация PDF справки 086/у через pdfmake
  const generateMedFormPDF = () => {
    // Для каждого поля, если пусто — подчеркивания
    const fio = medFormData.fio.trim() ? medFormData.fio : '____________________________________________________________';
    const birthDate = medFormData.birthDate.trim() ? medFormData.birthDate : '_______________________';
    const registration = medFormData.registration.trim() ? medFormData.registration : '____________________________________________________________';
    const studyPlace = medFormData.studyPlace.trim() ? medFormData.studyPlace : '____________________________________________________________';
    const address = medFormData.address.trim() ? medFormData.address : '____________________________________________________________';
    const docDefinition = {
      content: [
        { text: 'Приложение № 19', fontSize: 10, alignment: 'left' },
        { text: 'к приказу Министерства здравоохранения', fontSize: 10, alignment: 'left' },
        { text: 'Республики Таджикистан от 15 декабря 2014 г. № 834н', fontSize: 10, alignment: 'left', margin: [0, 0, 0, 10] },
        { text: 'МЕДИЦИНСКАЯ СПРАВКА № _______', fontSize: 14, bold: true, alignment: 'center', margin: [0, 10, 0, 0] },
        { text: '(врачебное профессионально-консультативное заключение)', fontSize: 10, alignment: 'center', margin: [0, 0, 0, 10] },
        { text: `1. Фамилия, имя, отчество: ${fio}`, fontSize: 11 },
        { text: `2. Дата рождения: ${birthDate}`, fontSize: 11 },
        { text: `3. Место регистрации: ${registration}`, fontSize: 11 },
        { text: `4. Место учебы, работы: ${studyPlace}`, fontSize: 11 },
        { text: `5. Адрес: ${address}`, fontSize: 11 },
        { text: '7. Объективные данные и состояние здоровья:', fontSize: 11, margin: [0, 10, 0, 0] },
        {
          table: {
            widths: ['*', '60%'],
            body: [
              ...med086uList.map(item => [
                { text: item.name, fontSize: 11 },
                { text: '____________________________________________________________', fontSize: 11 }
              ]),
              [
                { text: 'Данные флюорографии', fontSize: 11 },
                { text: '____________________________________________________________', fontSize: 11 }
              ],
              [
                { text: 'Данные лабораторных исследований', fontSize: 11 },
                { text: '____________________________________________________________', fontSize: 11 }
              ]
            ]
          },
          layout: 'noBorders',
          margin: [0, 5, 0, 5]
        },
        { text: '8. Заключение о профессиональной пригодности: ____________________________', fontSize: 11, margin: [0, 10, 0, 0] },
        { text: 'Дата выдачи справки: ____________________________', fontSize: 11 },
        { text: 'Ф.И.О. врача, выдавшего справку: ____________________________', fontSize: 11 },
        { text: 'Подпись врача: ____________________________', fontSize: 11 }
      ]
    };
    pdfMake.createPdf(docDefinition).download('med_spravka_086u.pdf');
  };
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Отчеты по записям
      </Typography>
      
      {/* Вкладки отчетов */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Нагрузка врачей" icon={<BarChartIcon />} iconPosition="start" />
          <Tab label="Статистика записей" icon={<PieChartIcon />} iconPosition="start" />
          <Tab label="Медицинская справка" icon={<AssignmentIndIcon />} iconPosition="start" />
        </Tabs>
      </Box>
      
      {/* Форма настройки отчета */}
      {activeTab !== 2 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Настройки отчета
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel id="date-range-label">Период</InputLabel>
                <Select
                  labelId="date-range-label"
                  value={dateRange}
                  label="Период"
                  onChange={handleDateRangeChange}
                >
                  <MenuItem key="day" value="day">Сегодня</MenuItem>
                  <MenuItem key="week" value="week">Текущая неделя</MenuItem>
                  <MenuItem key="month" value="month">Текущий месяц</MenuItem>
                  <MenuItem key="custom" value="custom">Произвольный период</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            {activeTab === 0 && (
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel id="doctor-label">Врач</InputLabel>
                  <Select
                    labelId="doctor-label"
                    value={selectedDoctor}
                    label="Врач"
                    onChange={handleDoctorChange}
                  >
                    <MenuItem key="all" value="">Все врачи</MenuItem>
                    {doctors.map((doctor, idx) => (
                      <MenuItem key={doctor.user_id ? `doctor-${doctor.user_id}` : `doctor-idx-${idx}`} value={doctor.user_id}>
                        {doctor.full_name} ({doctor.specialization_name || '—'})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            {dateRange === 'custom' && (
              <>
                <Grid item xs={12} md={6}>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                    <DatePicker
                      label="Начало периода"
                      value={startDate}
                      onChange={setStartDate}
                      renderInput={(params) => <TextField {...params} fullWidth />}
                    />
                  </LocalizationProvider>
                </Grid>
                <Grid item xs={12} md={6}>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                    <DatePicker
                      label="Конец периода"
                      value={endDate}
                      onChange={setEndDate}
                      renderInput={(params) => <TextField {...params} fullWidth />}
                      minDate={startDate}
                    />
                  </LocalizationProvider>
                </Grid>
              </>
            )}
            
            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end">
                <Button 
                  variant="contained" 
                  onClick={generateReport}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <BarChartIcon />}
                >
                  Сформировать отчет
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Paper>
      )}
      
      {/* Результаты отчета */}
      {error && activeTab !== 2 && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {activeTab === 2 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box display="flex" flexDirection="column" gap={2} mb={2}>
              <Typography variant="h6">Справка 086/у (Республика Таджикистан)</Typography>
              <Typography variant="body2" color="text.secondary">
                Заполните данные для генерации справки:
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField label="Фамилия, имя, отчество" name="fio" value={medFormData.fio} onChange={handleMedFormChange} fullWidth />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField label="Дата рождения" name="birthDate" value={medFormData.birthDate} onChange={handleMedFormChange} fullWidth placeholder="дд.мм.гггг" />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField label="Место учебы/работы" name="studyPlace" value={medFormData.studyPlace} onChange={handleMedFormChange} fullWidth />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField label="Адрес" name="address" value={medFormData.address} onChange={handleMedFormChange} fullWidth />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField label="Место регистрации" name="registration" value={medFormData.registration} onChange={handleMedFormChange} fullWidth />
                </Grid>
              </Grid>
              <Box display="flex" gap={2} mt={2}>
                <Button variant="contained" color="primary" onClick={generateMedFormPDF}>Скачать PDF</Button>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}
      
      {reportData && (
        <>
          {/* Краткий обзор */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">
                  Краткий обзор за период {format(reportData.startDate, 'dd.MM.yyyy')} — {format(reportData.endDate, 'dd.MM.yyyy')}
                </Typography>
                <Button 
                  variant="outlined" 
                  startIcon={<FileDownloadIcon />}
                  onClick={exportToCsv}
                >
                  Экспорт CSV
                </Button>
              </Box>
              
              <Grid container spacing={2}>
                {reportData.type === 'doctor_workload' && summary && (
                  <>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.totalDoctors}</Typography>
                        <Typography variant="body2" color="text.secondary">Врачей</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.totalAppointments}</Typography>
                        <Typography variant="body2" color="text.secondary">Всего записей</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.avgAppointmentsPerDoctor}</Typography>
                        <Typography variant="body2" color="text.secondary">Записей на врача</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.attendedAppointments}</Typography>
                        <Typography variant="body2" color="text.secondary">Завершено</Typography>
                      </Box>
                    </Grid>
                  </>
                )}
                
                {reportData.type === 'appointment_stats' && summary && (
                  <>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.totalAppointments}</Typography>
                        <Typography variant="body2" color="text.secondary">Всего записей</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.avgAppointmentsPerDay}</Typography>
                        <Typography variant="body2" color="text.secondary">Записей в день</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.completionRate}%</Typography>
                        <Typography variant="body2" color="text.secondary">Выполнено</Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4">{summary.cancellationRate}%</Typography>
                        <Typography variant="body2" color="text.secondary">Отменено</Typography>
                      </Box>
                    </Grid>
                  </>
                )}
              </Grid>
            </CardContent>
          </Card>
          
          {/* Детальные результаты */}
          <Paper>
            <TableContainer>
              {reportData.type === 'doctor_workload' && (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Врач</TableCell>
                      <TableCell>Специальность</TableCell>
                      <TableCell align="center">Всего записей</TableCell>
                      <TableCell align="center">Завершено</TableCell>
                      <TableCell align="center">Отменено</TableCell>
                      <TableCell align="center">Запланировано</TableCell>
                      <TableCell align="center">Ожидает</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reportData.results.length > 0 ? (
                      reportData.results.map((row) => (
                        <TableRow key={row.doctorId}>
                          <TableCell>{row.doctorName}</TableCell>
                          <TableCell>{row.specialty}</TableCell>
                          <TableCell align="center">{row.total}</TableCell>
                          <TableCell align="center">{row.attended}</TableCell>
                          <TableCell align="center">{row.cancelled}</TableCell>
                          <TableCell align="center">{row.scheduled}</TableCell>
                          <TableCell align="center">{row.pending}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} align="center">
                          Нет данных для отображения
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
              
              {reportData.type === 'appointment_stats' && (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Дата</TableCell>
                      <TableCell align="center">Всего записей</TableCell>
                      <TableCell align="center">Завершено</TableCell>
                      <TableCell align="center">Отменено</TableCell>
                      <TableCell align="center">Запланировано</TableCell>
                      <TableCell align="center">Ожидает подтверждения</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reportData.byDay.length > 0 ? (
                      reportData.byDay.map((row) => (
                        <TableRow key={row.date}>
                          <TableCell>{format(new Date(row.date), 'dd.MM.yyyy', { locale: ru })}</TableCell>
                          <TableCell align="center">{row.total}</TableCell>
                          <TableCell align="center">{row.attended}</TableCell>
                          <TableCell align="center">{row.cancelled}</TableCell>
                          <TableCell align="center">{row.scheduled}</TableCell>
                          <TableCell align="center">{row.pending}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          Нет данных для отображения
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </TableContainer>
          </Paper>
        </>
      )}
    </Container>
  );
};

export default RegistrarReports; 
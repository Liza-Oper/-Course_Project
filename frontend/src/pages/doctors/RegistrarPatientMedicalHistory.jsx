import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Tabs, Tab, CircularProgress, Alert, Button } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { useApp } from '../../context/AppContext';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import PatientAndDoctorAppointmentService from '../../services/for_appointments/PatientAndDoctor';
import PatientCard from '../../components/patientHistory/PatientCard';
import VisitList from '../../components/patientHistory/VisitList';
import VisitDetailsDialog from '../../components/patientHistory/VisitDetailsDialog';
import LabResultsTab from '../../components/patientHistory/LabResultsTab';
import AppointmentList from '../../components/patientHistory/AppointmentList';
import LabResultDetailsDialog from '../../components/patientHistory/LabResultDetailsDialog';
import labResultsService from '../../services/labResultsService';

// Компонент для просмотра полной истории болезни пациента регистратором
const RegistrarPatientMedicalHistory = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { addNotification } = useApp();
  
  const [medicalRecord, setMedicalRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTab, setCurrentTab] = useState(0);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [appointmentDialogOpen, setAppointmentDialogOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [labResults, setLabResults] = useState([]);
  const [selectedLabResult, setSelectedLabResult] = useState(null);
  const [labResultDialogOpen, setLabResultDialogOpen] = useState(false);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // История болезни (визиты)
        const record = await PatientAndDoctorAppointmentService.getPatientMedicalHistory(patientId);
        setMedicalRecord(record);
        setError(null);
        // История приёмов (appointments)
        try {
          const appointmentsData = await DocAndRegAppointmentService.getPatientAppointments(patientId, { status: 'scheduled' });
          setAppointments(Array.isArray(appointmentsData) ? appointmentsData : (appointmentsData?.results || []));
        } catch (err) {
          setAppointments([]);
        }
        // Анализы
        try {
          const labResultsData = await labResultsService.getLabResultsByPatient(patientId);
          setLabResults(labResultsData.results || labResultsData || []);
        } catch (err) {
          setLabResults([]);
        }
      } catch (err) {
        setError('Не удалось загрузить историю болезни пациента');
        setMedicalRecord(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [patientId]);
  
  const handleTabChange = (e, v) => setCurrentTab(v);
  const handleViewVisitDetails = (entry) => {
    setSelectedVisit(entry);
    setDetailsDialogOpen(true);
  };
  const handleViewLabResult = (result) => {
    setSelectedLabResult(result);
    setLabResultDialogOpen(true);
  };
  const handleViewAppointmentDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setAppointmentDialogOpen(true);
  };
  
  if (loading) {
    return <Box display="flex" justifyContent="center" alignItems="center" height="80vh"><CircularProgress /></Box>;
  }
  if (error) {
    return <Box mt={3}><Alert severity="error">{error}</Alert></Box>;
  }
  if (!medicalRecord) {
    return <Box mt={3}><Alert severity="warning">История болезни не найдена</Alert></Box>;
  }
  
  return (
    <Box sx={{ my: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">История болезни пациента</Typography>
        <Box>
          <Button variant="outlined" onClick={() => navigate(-1)} sx={{ mr: 2 }}>Назад</Button>
          <Button variant="contained" color="primary" startIcon={<CalendarTodayIcon />} onClick={() => navigate('/appointment-schedule', { state: { selectedPatient: medicalRecord.patient_data } })}>
            Записать на приём
          </Button>
        </Box>
      </Box>
      <PatientCard patientData={medicalRecord.patient_data} recordId={medicalRecord.record_id} />
      <Paper sx={{ mb: 3 }}>
        <Tabs value={currentTab} onChange={handleTabChange} indicatorColor="primary" textColor="primary" sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="История записей" />
          <Tab label="История визитов" />
          <Tab label="Результаты анализов" />
        </Tabs>
        <Box sx={{ p: 3, display: currentTab === 0 ? 'block' : 'none' }}>
          <AppointmentList appointments={appointments} onSelect={handleViewAppointmentDetails} />
        </Box>
        <Box sx={{ p: 3, display: currentTab === 1 ? 'block' : 'none' }}>
          <VisitList entries={medicalRecord.entries} onSelect={handleViewVisitDetails} />
        </Box>
        <Box sx={{ p: 3, display: currentTab === 2 ? 'block' : 'none' }}>
          <LabResultsTab labResults={labResults} onView={handleViewLabResult} />
        </Box>
      </Paper>
      <VisitDetailsDialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} entry={selectedVisit} />
      <LabResultDetailsDialog
        open={labResultDialogOpen}
        onClose={() => setLabResultDialogOpen(false)}
        labResult={selectedLabResult}
      />
    </Box>
  );
};

export default RegistrarPatientMedicalHistory; 
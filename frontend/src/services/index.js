import api from './api';
import authService from './authService';
import AllAppointmentService from './for_appointments/All_Roles';
import PatientAndRegisterAppointmentService from './for_appointments/PatientAndRegister';
import PatientAndDoctorAppointmentService from './for_appointments/PatientAndDoctor';
import DocAndRegAppointmentService from './for_appointments/DoctorAndRegister';
import PatientAppointmentService from './for_appointments/Patient';
import DoctorAppointmentService from './for_appointments/Doctor';
import labResultsService from './labResultsService';
import dashboardService from './dashboardService';
import userService from './userService';

export {
  api,
  authService,
  AllAppointmentService,
  PatientAndRegisterAppointmentService,
  PatientAndDoctorAppointmentService,
  DocAndRegAppointmentService,
  PatientAppointmentService,
  DoctorAppointmentService,
  labResultsService,
  dashboardService,
  userService
}; 
import React, { Suspense } from 'react';
import { Container, CircularProgress, Alert, Box, Button } from '@mui/material';
import DoctorSchedulePage from '../../components/DoctorScheduleForReg/DoctorSchedulePage';
import { ErrorBoundary } from 'react-error-boundary';

/**
 * Страница расписания врачей для регистраторов с обработкой ошибок
 */
const DoctorScheduleForReg = () => {
  const ErrorFallback = ({ error, resetErrorBoundary }) => (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Alert 
        severity="error" 
        action={
          <Button color="inherit" size="small" onClick={resetErrorBoundary}>
            Попробовать снова
          </Button>
        }
      >
        Произошла ошибка при загрузке расписания: {error.message}
      </Alert>
    </Container>
  );

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <Suspense fallback={
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
          <CircularProgress />
        </Box>
      }>
        <DoctorSchedulePage />
      </Suspense>
    </ErrorBoundary>
  );
};

export default DoctorScheduleForReg; 
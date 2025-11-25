import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Grid, Box } from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const VisitDetailsDialog = ({ open, onClose, entry }) => {
  if (!entry) return null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Детали визита</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2">Дата визита:</Typography>
            <Typography variant="body1" gutterBottom>
              {format(new Date(entry.visit_date), 'dd.MM.yyyy', { locale: ru })}
            </Typography>
            <Typography variant="subtitle2">Врач:</Typography>
            <Typography variant="body1" gutterBottom>{entry.doctor_name || '—'}</Typography>
            <Typography variant="subtitle2">Специальность:</Typography>
            <Typography variant="body1" gutterBottom>{entry.doctor_specialty || '—'}</Typography>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2">Диагноз:</Typography>
            {entry.diagnoses && entry.diagnoses.length > 0 ? (
              entry.diagnoses.map(d => (
                <Typography key={d.id} variant="body1" gutterBottom>{d.text}</Typography>
              ))
            ) : (
              <Typography variant="body1" gutterBottom color="textSecondary">Диагноз не указан</Typography>
            )}
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Назначения:</Typography>
            {entry.prescriptions && entry.prescriptions.length > 0 ? (
              entry.prescriptions.map(p => (
                <Typography key={p.id} variant="body1" gutterBottom>{p.text}</Typography>
              ))
            ) : (
              <Typography variant="body1" gutterBottom color="textSecondary">Назначения не указаны</Typography>
            )}
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Рекомендации:</Typography>
            {entry.recommendations && entry.recommendations.length > 0 ? (
              entry.recommendations.map(r => (
                <Typography key={r.id} variant="body1" gutterBottom>{r.text}</Typography>
              ))
            ) : (
              <Typography variant="body1" gutterBottom color="textSecondary">Рекомендации не указаны</Typography>
            )}
          </Grid>
          <Grid item xs={12}>
            <Typography variant="subtitle2">Примечания:</Typography>
            <Typography variant="body1">{entry.notes || 'Нет примечаний'}</Typography>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};

export default VisitDetailsDialog; 
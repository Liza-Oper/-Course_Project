import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails, Typography, Grid, Box, Button, Chip } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const VisitList = ({ entries, onSelect }) => {
  if (!entries || entries.length === 0) {
    return <Typography color="text.secondary">История визитов отсутствует</Typography>;
  }
  return (
    <Box>
      {entries.map((entry) => (
        <Accordion key={entry.entry_id} sx={{ mb: 1 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Grid container spacing={1} alignItems="center">
              <Grid item xs={12} sm={3}>
                <Typography variant="subtitle1">
                  {format(new Date(entry.visit_date), 'dd.MM.yyyy', { locale: ru })}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Typography variant="subtitle1">{entry.doctor_name || '—'}</Typography>
              </Grid>
              <Grid item xs={12} sm={5}>
                <Typography variant="subtitle1" color="text.secondary">{entry.doctor_specialty || '—'}</Typography>
              </Grid>
            </Grid>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="subtitle2">Диагноз:</Typography>
                {entry.diagnoses && entry.diagnoses.length > 0 ? (
                  <Typography variant="body2">{entry.diagnoses[0].text}</Typography>
                ) : (
                  <Typography variant="body2" color="textSecondary">Диагноз не указан</Typography>
                )}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2">Назначения:</Typography>
                {entry.prescriptions && entry.prescriptions.length > 0 ? (
                  <Typography variant="body2">{entry.prescriptions[0].text}</Typography>
                ) : (
                  <Typography variant="body2" color="textSecondary">Назначения не указаны</Typography>
                )}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2">Рекомендации:</Typography>
                {entry.recommendations && entry.recommendations.length > 0 ? (
                  <Typography variant="body2">{entry.recommendations[0].text}</Typography>
                ) : (
                  <Typography variant="body2" color="textSecondary">Рекомендации не указаны</Typography>
                )}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2">Примечания:</Typography>
                <Typography variant="body2">{entry.notes || 'Нет примечаний'}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Button variant="outlined" size="small" onClick={() => onSelect(entry)}>
                  Подробнее
                </Button>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
};

export default VisitList; 
import React from 'react';
import { Table, TableHead, TableBody, TableRow, TableCell, Chip, IconButton, Typography } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const LabResultsTab = ({ labResults, onView }) => {
  if (!labResults || labResults.length === 0) {
    return <Typography color="text.secondary">Результаты анализов отсутствуют</Typography>;
  }
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>Дата</TableCell>
          <TableCell>Тип анализа</TableCell>
          <TableCell>Статус</TableCell>
          <TableCell>Действия</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {labResults.map(result => (
          <TableRow key={result.result_id}>
            <TableCell>{format(new Date(result.created_at), 'dd.MM.yyyy', { locale: ru })}</TableCell>
            <TableCell>{result.analysis_type?.name || '—'}</TableCell>
            <TableCell>
                  {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                  {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                  {result.status === 'ready' && <Chip label="Выполнен" color="success" size="small" />}
                  {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                  {!['pending', 'in_progress', 'ready', 'delivered'].includes(result.status) && result.status}
            </TableCell>
            <TableCell>
              <IconButton onClick={() => onView(result)}><VisibilityIcon /></IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default LabResultsTab; 
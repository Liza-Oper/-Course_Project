import React from 'react';
import { Container, Typography, Paper, Button, Box } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';

const Unauthorized = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  return (
    <Container maxWidth="md" sx={{ mt: 8, mb: 8 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h4" component="h1" color="error" gutterBottom>
          Доступ запрещен
        </Typography>
        <Typography variant="body1" paragraph>
          У вас недостаточно прав для доступа к запрошенной странице.
        </Typography>
        <Box sx={{ mt: 4 }}>
          <Button variant="contained" onClick={() => navigate('/', { replace: true })}>
            Вернуться на главную
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Unauthorized; 
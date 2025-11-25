// src/components/DoctorFilter.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  CircularProgress,
} from '@mui/material';
import { useAppointment } from '../../context/AppointmentContext';
import AllAppointmentService from '../../services/for_appointments/All_Roles';

// запасной ключ, если id отсутствует
const getId = (obj, idx) => obj.id ?? obj.pk ?? obj.uuid ?? obj.department_id ?? obj.specialization_id ?? idx;

function DoctorFilter({ onChange }) {
  /* -------------------------------------------------- state */
  const [departments, setDepartments] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const { loading: contextLoading } = useAppointment();

  const [department, setDepartment] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [name, setName] = useState('');

  const [loadingDeps, setLoadingDeps] = useState(false);
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  
  // Ref для хранения предыдущих значений фильтров
  const prevFiltersRef = useRef({ department: '', specialization: '', name: '' });
  // Ref для отслеживания, загружены ли данные
  const dataLoadedRef = useRef({ departments: false, specializations: false });

  /* -------------------------------------------------- helpers */
  const emitFilters = useCallback(
    (d, s, n) => {
      const newFilters = {
        department: d,
        specialization: s,
        name: n.trim(),
      };
      
      // Проверяем, изменились ли фильтры
      const prevFilters = prevFiltersRef.current;
      if (
        prevFilters.department !== newFilters.department ||
        prevFilters.specialization !== newFilters.specialization || 
        prevFilters.name !== newFilters.name
      ) {
        // Обновляем ref с предыдущими значениями
        prevFiltersRef.current = newFilters;
        // Вызываем onChange только если фильтры действительно изменились
        onChange?.(newFilters);
      }
    },
    [onChange]
  );

  /* -------------------------------------------------- effects */

  // ─── 1. загрузка отделений ──────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    
    // Загружаем отделения только если они еще не были загружены
    if (!dataLoadedRef.current.departments) {
      (async () => {
        try {
          setLoadingDeps(true);
          // Получаем данные из кэша или делаем новый запрос
          const resp = await AllAppointmentService.getDepartments();
          if (!cancelled) {
            setDepartments(resp.results ?? resp);
            dataLoadedRef.current.departments = true;
          }
        } finally {
          if (!cancelled) setLoadingDeps(false);
        }
      })();
    }
    
    return () => {
      cancelled = true;
    };
  }, []);

  // ─── 2. загрузка специализаций при смене отдела ─────────────
  useEffect(() => {
    let cancelled = false;
    
    (async () => {
      try {
        if (department === '') {
          // загружаем все специальности только если они еще не были загружены
          if (!dataLoadedRef.current.specializations) {
            setLoadingSpecs(true);
            const resp = await AllAppointmentService.getSpecializations();
            if (!cancelled) {
              setSpecializations(resp.results ?? resp);
              dataLoadedRef.current.specializations = true;
            }
          }
          return;
        }

        // Для отдела всегда загружаем специализации, т.к. они фильтруются
        setLoadingSpecs(true);
        const resp = await AllAppointmentService.getSpecializationsByDepartment(department);
        if (!cancelled) setSpecializations(resp.results ?? resp);
      } finally {
        if (!cancelled) setLoadingSpecs(false);
        // при смене департамента сбрасываем выбранную спец-ть
        if (!cancelled && department !== prevFiltersRef.current.department) {
          setSpecialization('');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [department]);

  // ─── 3. сообщаем родителю о любых изменениях ────────────────
  useEffect(() => {
    emitFilters(department, specialization, name);
  }, [department, specialization, name, emitFilters]);

  /* -------------------------------------------------- render */
  return (
    <Grid container spacing={3}>
      {/* ─── департамент ─────────────────────────────────── */}
      <Grid item xs={12} md={4}>
        <FormControl fullWidth>
          <InputLabel>Департамент</InputLabel>
          <Select
            label="Департамент"
            value={department}
            onChange={(e) =>
              setDepartment(e.target.value === '' ? '' : Number(e.target.value))
            }
            endAdornment={loadingDeps && <CircularProgress size={18} />}
          >
            <MenuItem value="">
              <em>Все департаменты</em>
            </MenuItem>
            {departments.map((d, idx) => (
              <MenuItem key={getId(d, idx)} value={Number(getId(d, idx))}>
                {d.name ?? `Отделение #${getId(d, idx)}`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>

      {/* ─── специальность ─────────────────────────────────── */}
      <Grid item xs={12} md={4}>
        <FormControl fullWidth disabled={loadingSpecs}>
          <InputLabel>Специальность</InputLabel>
          <Select
            label="Специальность"
            value={specialization}
            onChange={(e) =>
              setSpecialization(e.target.value === '' ? '' : Number(e.target.value))
            }
            endAdornment={loadingSpecs && <CircularProgress size={18} />}
          >
            <MenuItem value="">
              <em>Все специальности</em>
            </MenuItem>
            {specializations.map((s, idx) => (
              <MenuItem key={getId(s, idx)} value={Number(getId(s, idx))}>
                {s.name ?? `Спец. #${getId(s, idx)}`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>

      {/* ─── ФИО врача ────────────────────────────────────── */}
      <Grid item xs={12} md={4}>
        <TextField
          fullWidth
          label="ФИО врача"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Grid>
    </Grid>
  );
}

export default DoctorFilter;

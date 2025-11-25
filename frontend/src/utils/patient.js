// Извлекаем дату рождения, не дублируя кучу if-ов
export const extractBirthDate = (p = {}) => {
  const keys = [
    'patient_dob', 'date_of_birth', 'dob', 'birthdate',
    'birth_date', 'dateOfBirth', 'birth_day', 'birthdayDate', 
    'patientDob', 'patient_birth_date', 'born_date'
  ];
  
  for (const k of keys) if (p[k]) return p[k];

  if (p.patient_info)
    for (const k of keys) if (p.patient_info[k]) return p.patient_info[k];

  // fallback: ищем «birth» / «dob» в ключах
  const dynamic = Object.keys(p)
    .find(k => /birth|dob|date/i.test(k.toLowerCase()) && !/update/i.test(k.toLowerCase()));
  
  return dynamic ? p[dynamic] : null;
}; 
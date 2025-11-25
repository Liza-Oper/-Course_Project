window.generatePDF = () => {
    const { jsPDF } = window.jspdf;
  
    const doc = new jsPDF();
    doc.setFont('Roboto_Regular'); // имя шрифта из .js файла
    doc.setFontSize(16);
    doc.text('Привет, мир! Это PDF с русским текстом.', 10, 20);
    doc.save('example.pdf');
  };
  
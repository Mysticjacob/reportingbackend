const ExcelJS = require('exceljs');

exports.reportsToExcel = async (reports, res) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Reports');
  ws.columns = [
    { header: 'Date', key: 'dateOfLecture', width: 14 },
    { header: 'Week', key: 'weekOfReporting', width: 10 },
    { header: 'Course Code', key: 'courseCode', width: 14 },
    { header: 'Course Name', key: 'courseName', width: 28 },
    { header: 'Class', key: 'className', width: 16 },
    { header: 'Lecturer', key: 'lecturerName', width: 22 },
    { header: 'Venue', key: 'venue', width: 14 },
    { header: 'Time', key: 'scheduledTime', width: 12 },
    { header: 'Present', key: 'actualStudentsPresent', width: 10 },
    { header: 'Registered', key: 'totalRegisteredStudents', width: 12 },
    { header: 'Topic', key: 'topicTaught', width: 30 },
    { header: 'Outcomes', key: 'learningOutcomes', width: 30 },
    { header: 'Recommendations', key: 'recommendations', width: 30 },
    { header: 'PRL Feedback', key: 'prlFeedback', width: 30 },
  ];
  ws.getRow(1).font = { bold: true };
  reports.forEach(r => ws.addRow(r));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=reports.xlsx');
  await wb.xlsx.write(res);
  res.end();
};

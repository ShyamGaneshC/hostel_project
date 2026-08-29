import { ResidentItem } from '../components/DashboardPreview';
import { RegisteredAccount } from '../types/auth';

/**
 * Utility to convert string data into a CSV blob and trigger browser download
 */
export function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export array of assigned Resident items to CSV
 */
export function exportResidentsToCSV(residents: ResidentItem[], hostelBlockName: string = 'Hostel') {
  if (!residents || residents.length === 0) return false;

  const headers = ['S.No', 'Student Name', 'Register Number (Reg No)', 'Contact Phone', 'Room Number', 'Assigned Date'];
  
  const rows = residents.map((res, index) => [
    index + 1,
    `"${res.studentName.replace(/"/g, '""')}"`,
    `"${res.regNo.replace(/"/g, '""')}"`,
    `"${res.contactNumber.replace(/"/g, '""')}"`,
    `"${res.roomNumber.replace(/"/g, '""')}"`,
    `"${res.assignedAt.replace(/"/g, '""')}"`
  ]);

  const csvString = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  const filename = `${hostelBlockName.toLowerCase().replace(/\s+/g, '_')}_students_${new Date().toISOString().split('T')[0]}.csv`;
  
  downloadCSV(filename, csvString);
  return true;
}

/**
 * Download sample CSV template for Wardens to quickly bulk import students
 */
export function downloadSampleCSVTemplate() {
  const sampleContent = `Student Name,Register Number,Contact Phone,Room Number
Alex Rivera,2026-CS-101,9876543210,G-01
Priya Sharma,2026-CS-102,9876543211,G-01
David Chen,2026-CS-103,9876543212,101
Ananya Patel,2026-CS-104,9876543213,102
Marcus Vance,2026-CS-105,9876543214,103`;

  downloadCSV('sample_student_import_template.csv', sampleContent);
}

/**
 * Parse uploaded CSV file text into structured ResidentItem array
 */
export function parseStudentsCSV(csvText: string): Partial<ResidentItem>[] {
  const lines = csvText.split(/\r\n|\n/).map(line => line.trim()).filter(line => line.length > 0);
  if (lines.length <= 1) return [];

  // Skip header line (index 0)
  const results: Partial<ResidentItem>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    // Split by comma ignoring commas inside quotes
    const rawCols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
    const cleanCols = rawCols.map(col => col.replace(/^"|"$/g, '').trim());

    if (cleanCols.length >= 3) {
      // Columns: Student Name, Reg No, Contact Phone, Room Number
      const name = cleanCols[0] || `Student ${i}`;
      const reg = cleanCols[1] || `2026-REG-${100 + i}`;
      const phone = (cleanCols[2] || '9876543210').replace(/\D/g, '').slice(0, 10);
      const room = cleanCols[3] || 'G-01';

      results.push({
        studentName: name,
        regNo: reg,
        contactNumber: phone.length === 10 ? phone : '9876543210',
        roomNumber: room
      });
    }
  }

  return results;
}

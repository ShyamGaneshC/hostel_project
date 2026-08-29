import React, { useState } from 'react';
import {
  User, Shield, DoorOpen, LogOut, CheckCircle2, Plus, Building,
  Trash2, Layers, Search, Sparkles, Check, X, Users, Settings, Info, ChevronRight, Camera, Phone, Hash, AlertTriangle,
  CalendarCheck, Calendar, XCircle, Clock, UserX, Download, FileText, Printer, Pencil, Upload, FileSpreadsheet
} from 'lucide-react';
import { UserProfile } from '../types/auth';

import { exportResidentsToCSV, parseStudentsCSV, downloadSampleCSVTemplate } from '../utils/csvExporter';

interface DashboardPreviewProps {
  user: UserProfile;
  onLogout: () => void;
  addToast: (title: string, msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export interface RoomItem {
  id: string;
  roomNumber: string;
  floorCode: string; // 'G', '1', '2', '3'
  maxCapacity: number; // Max allowed students
  createdAt: string;
}

export interface FloorItem {
  code: string; // 'G', '1', '2', '3'
  name: string; // 'Ground Floor (G)', '1st Floor (Floor 1)'
  level: number; // 0 for G, 1 for 1st floor, 2 for 2nd floor, etc.
}

export interface ResidentItem {
  id: string;
  studentName: string;
  regNo: string;
  contactNumber: string;
  roomNumber: string;
  photoUrl?: string; // Data URL of uploaded photo
  assignedAt: string;
}

export interface AttendanceRecord {
  id: string;
  residentId: string;
  studentName: string;
  regNo: string;
  roomNumber: string;
  floorCode: string;
  date: string; // YYYY-MM-DD
  status: 'PRESENT' | 'ABSENT';
  markedAt: string;
}

type SidebarMenuTab = 'hostel_info' | 'residents' | 'attendance' | 'absentees';

export const DashboardPreview: React.FC<DashboardPreviewProps> = ({
  user,
  onLogout,
  addToast
}) => {
  // Sidebar active tab ('hostel_info' selected by default)
  const [activeTab, setActiveTab] = useState<SidebarMenuTab>('hostel_info');

  // Floors state (Starts clean)
  const [floors, setFloors] = useState<FloorItem[]>([]);

  // Rooms state (Starts clean)
  const [rooms, setRooms] = useState<RoomItem[]>([]);

  // Residents state (Starts clean)
  const [residents, setResidents] = useState<ResidentItem[]>([]);

  // Attendance Records state
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);

  // Active Floor filter & search for Hostel Info & Residents
  const [selectedFloorCode, setSelectedFloorCode] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [residentSearchQuery, setResidentSearchQuery] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];
  const [attFloorCode, setAttFloorCode] = useState<string>('ALL');
  const [attRoomNumber, setAttRoomNumber] = useState<string>('ALL');
  const [attDate, setAttDate] = useState<string>(todayStr);
  const [attSelectedStudentId, setAttSelectedStudentId] = useState<string>('ALL');
  const [attStatusFilter, setAttStatusFilter] = useState<'PENDING' | 'MARKED' | 'ALL'>('PENDING');

  // Confirmation Consent Modal state for marking attendance
  const [confirmMarkModal, setConfirmMarkModal] = useState<{
    resident: ResidentItem;
    status: 'PRESENT' | 'ABSENT';
  } | null>(null);

  // Absentees Filter State
  const [absFloorCode, setAbsFloorCode] = useState<string>('ALL');
  const [absRoomNumber, setAbsRoomNumber] = useState<string>('ALL');
  const [absDate, setAbsDate] = useState<string>(todayStr);

  // Modal State for adding a room
  const [isAddRoomModalOpen, setIsAddRoomModalOpen] = useState(false);
  const [newRoomFloor, setNewRoomFloor] = useState('G');
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomMaxCapacity, setNewRoomMaxCapacity] = useState<string | number>('2');

  // Modal State for adding/editing a student resident
  const [isAddResidentModalOpen, setIsAddResidentModalOpen] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [assignedRoomNumber, setAssignedRoomNumber] = useState('');
  const [studentPhoto, setStudentPhoto] = useState<string | null>(null);

  // Auto-increment & Add Next Floor function (G -> 1 -> 2 -> 3 -> 4 ...)
  const handleAddNextFloor = () => {
    let nextLevel = 0;
    let nextCode = 'G';
    let nextName = 'Ground Floor (G)';

    if (floors.length > 0) {
      const lastFloor = floors[floors.length - 1];
      nextLevel = lastFloor.level + 1;
      nextCode = `${nextLevel}`;

      const ordinalSuffix = (n: number) => {
        const s = ['th', 'st', 'nd', 'rd'];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };

      nextName = `${ordinalSuffix(nextLevel)} Floor (Floor ${nextLevel})`;
    }

    const newFloor: FloorItem = {
      code: nextCode,
      name: nextName,
      level: nextLevel
    };

    setFloors([...floors, newFloor]);
    addToast('Floor Created', `Successfully created ${nextName}!`, 'success');
  };

  // Helper to suggest auto-increment room number for selected floor
  const suggestRoomNumberForFloor = (floorCode: string) => {
    const floorRooms = rooms.filter((r) => r.floorCode === floorCode);
    const count = floorRooms.length + 1;

    if (floorCode === 'G') {
      const numStr = count < 10 ? `0${count}` : `${count}`;
      return `G-${numStr}`;
    } else {
      const levelNum = parseInt(floorCode, 10) || 1;
      const numStr = count < 10 ? `0${count}` : `${count}`;
      return `${levelNum}${numStr}`;
    }
  };

  // Open Add Room modal
  const handleOpenAddRoomModal = (targetFloorCode?: string) => {
    let currentFloors = floors;
    if (currentFloors.length === 0) {
      const gFloor: FloorItem = { code: 'G', name: 'Ground Floor (G)', level: 0 };
      currentFloors = [gFloor];
      setFloors([gFloor]);
      addToast('Ground Floor Created', 'Auto-created Ground Floor (G) for room allocation.', 'info');
    }
    const floorToUse = targetFloorCode || currentFloors[0].code;
    setNewRoomFloor(floorToUse);
    setNewRoomNumber(suggestRoomNumberForFloor(floorToUse));
    setNewRoomMaxCapacity('2');
    setIsAddRoomModalOpen(true);
  };

  // Update room number when floor selection changes in modal
  const handleFloorChangeInModal = (floorCode: string) => {
    setNewRoomFloor(floorCode);
    setNewRoomNumber(suggestRoomNumberForFloor(floorCode));
  };

  // Create Room
  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNumber.trim()) {
      addToast('Missing Room Number', 'Please enter a valid room number.', 'error');
      return;
    }

    if (rooms.some((r) => r.roomNumber.toLowerCase() === newRoomNumber.trim().toLowerCase())) {
      addToast('Duplicate Room', `Room ${newRoomNumber} already exists.`, 'error');
      return;
    }

    const parsedCap = parseInt(String(newRoomMaxCapacity), 10);
    const finalCapacity = isNaN(parsedCap) || parsedCap < 1 ? 2 : parsedCap;

    const newRoom: RoomItem = {
      id: `rm_${Math.random().toString(36).substring(2, 9)}`,
      roomNumber: newRoomNumber.trim(),
      floorCode: newRoomFloor,
      maxCapacity: finalCapacity,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setRooms([...rooms, newRoom]);
    setIsAddRoomModalOpen(false);
    addToast('Room Created', `Created Room ${newRoom.roomNumber} (Max ${newRoom.maxCapacity} Students) on Floor ${newRoomFloor}`, 'success');
  };

  // Delete Room
  const handleDeleteRoom = (roomId: string, roomNum: string) => {
    setRooms(rooms.filter((r) => r.id !== roomId));
    setResidents(residents.filter((res) => res.roomNumber !== roomNum));
    addToast('Room Deleted', `Room ${roomNum} deleted.`, 'warning');
  };

  // Open Add Resident Modal
  const handleOpenAddResidentModal = () => {
    let activeRooms = rooms;

    if (activeRooms.length === 0) {
      let activeFloors = floors;
      if (activeFloors.length === 0) {
        const gFloor: FloorItem = { code: 'G', name: 'Ground Floor (G)', level: 0 };
        activeFloors = [gFloor];
        setFloors([gFloor]);
      }
      const defaultRoom: RoomItem = {
        id: `rm_g01`,
        roomNumber: 'G-01',
        floorCode: 'G',
        maxCapacity: 2,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      activeRooms = [defaultRoom];
      setRooms([defaultRoom]);
      addToast('Auto-Created Room G-01', 'Created Room G-01 so you can assign your student immediately!', 'info');
    }

    setStudentName('');
    setRegNo('');
    setContactNumber('');
    setAssignedRoomNumber(activeRooms[0]?.roomNumber || 'G-01');
    setStudentPhoto(null);
    setEditingResidentId(null);
    setIsAddResidentModalOpen(true);
  };

  // Open Edit Resident Modal
  const handleOpenEditResidentModal = (resident: ResidentItem) => {
    setEditingResidentId(resident.id);
    setStudentName(resident.studentName);
    setRegNo(resident.regNo);
    setContactNumber(resident.contactNumber);
    setAssignedRoomNumber(resident.roomNumber);
    setStudentPhoto(resident.photoUrl || null);
    setIsAddResidentModalOpen(true);
  };

  // Handle Photo File Upload Selection
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        addToast('File Too Large', 'Please upload a photo under 5MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setStudentPhoto(reader.result as string);
        addToast('Photo Uploaded', 'Student profile picture preview ready.', 'info');
      };
      reader.readAsDataURL(file);
    }
  };

  // Ref for hidden CSV file input
  const csvFileInputRef = React.useRef<HTMLInputElement>(null);

  // Bulk CSV Upload Handler for Wardens
  const handleCSVFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const csvText = event.target?.result as string;
      if (!csvText) {
        addToast('Empty File', 'The uploaded CSV file is empty.', 'error');
        return;
      }

      const parsedItems = parseStudentsCSV(csvText);
      if (parsedItems.length === 0) {
        addToast('No Valid Rows', 'Could not parse student data from CSV. Please check formatting or download the Sample Template.', 'error');
        return;
      }

      const newResidents: ResidentItem[] = parsedItems.map((item, idx) => ({
        id: `res_csv_${Math.random().toString(36).substring(2, 9)}_${idx}`,
        studentName: item.studentName || 'Student Resident',
        regNo: item.regNo || `2026-REG-${100 + idx}`,
        contactNumber: item.contactNumber || '9876543210',
        roomNumber: item.roomNumber || 'G-01',
        assignedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
      }));

      const updatedResidentsList = [...residents, ...newResidents];
      setResidents(updatedResidentsList);

      addToast(
        'Bulk CSV Import Success!',
        `Successfully imported ${newResidents.length} student resident details automatically!`,
        'success'
      );
    };

    reader.readAsText(file);
    e.target.value = '';
  };

  // Assign Student Resident Submit
  const handleAssignStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentName.trim()) {
      addToast('Missing Name', 'Please enter student full name.', 'error');
      return;
    }
    if (!regNo.trim()) {
      addToast('Missing Reg No', 'Please enter student Register Number (Reg No).', 'error');
      return;
    }
    const cleanContact = contactNumber.replace(/\D/g, '');
    if (cleanContact.length !== 10) {
      addToast('Invalid Phone Number', 'Student contact phone number must be exactly 10 digits (e.g. 9876543210).', 'error');
      return;
    }

    if (!assignedRoomNumber) {
      addToast('Missing Room', 'Please select a room to assign.', 'error');
      return;
    }

    const targetRoom = rooms.find((r) => r.roomNumber === assignedRoomNumber);
    const currentAssignedCount = residents.filter(
      (res) => res.roomNumber === assignedRoomNumber && res.id !== editingResidentId
    ).length;
    const maxAllowed = targetRoom?.maxCapacity || 2;

    if (currentAssignedCount >= maxAllowed) {
      addToast(
        'Room Capacity Full!',
        `Room ${assignedRoomNumber} has reached its maximum limit of ${maxAllowed} students. Cannot assign more.`,
        'error'
      );
      return;
    }

    if (editingResidentId) {
      // EDIT EXISTING RESIDENT
      setResidents(
        residents.map((res) => {
          if (res.id === editingResidentId) {
            return {
              ...res,
              studentName: studentName.trim(),
              regNo: regNo.trim(),
              contactNumber: contactNumber.trim(),
              roomNumber: assignedRoomNumber,
              photoUrl: studentPhoto || undefined
            };
          }
          return res;
        })
      );

      // Synchronize Attendance Records
      const targetRoomObj = rooms.find((r) => r.roomNumber === assignedRoomNumber);
      const floorCode = targetRoomObj?.floorCode || 'G';

      setAttendanceRecords(
        attendanceRecords.map((rec) => {
          if (rec.residentId === editingResidentId) {
            return {
              ...rec,
              studentName: studentName.trim(),
              regNo: regNo.trim(),
              roomNumber: assignedRoomNumber,
              floorCode: floorCode
            };
          }
          return rec;
        })
      );

      setIsAddResidentModalOpen(false);
      setEditingResidentId(null);
      addToast(
        'Resident Details Updated!',
        `Successfully updated information for ${studentName.trim()}!`,
        'success'
      );
    } else {
      // CREATE NEW RESIDENT
      const newResident: ResidentItem = {
        id: `res_${Math.random().toString(36).substring(2, 9)}`,
        studentName: studentName.trim(),
        regNo: regNo.trim(),
        contactNumber: contactNumber.trim(),
        roomNumber: assignedRoomNumber,
        photoUrl: studentPhoto || undefined,
        assignedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
      };

      const updatedResidents = [...residents, newResident];
      setResidents(updatedResidents);
      setIsAddResidentModalOpen(false);
      
      // Auto export CSV on student creation
      exportResidentsToCSV(updatedResidents, user.hostelBlock);

      addToast(
        'Resident Assigned & CSV Exported!',
        `Successfully assigned ${newResident.studentName} to Room ${newResident.roomNumber} & saved CSV!`,
        'success'
      );
    }
  };

  // Unassign/Delete Resident
  const handleDeleteResident = (residentId: string, name: string) => {
    setResidents(residents.filter((res) => res.id !== residentId));
    addToast('Resident Unassigned', `Removed ${name} from room allocation.`, 'info');
  };

  // Mark Attendance Function (Present / Absent)
  const handleMarkAttendance = (resident: ResidentItem, status: 'PRESENT' | 'ABSENT') => {
    const resRoom = rooms.find((r) => r.roomNumber === resident.roomNumber);
    const floorCode = resRoom?.floorCode || 'G';

    const filtered = attendanceRecords.filter(
      (rec) => !(rec.residentId === resident.id && rec.date === attDate)
    );

    const newRecord: AttendanceRecord = {
      id: `att_${Math.random().toString(36).substring(2, 9)}`,
      residentId: resident.id,
      studentName: resident.studentName,
      regNo: resident.regNo,
      roomNumber: resident.roomNumber,
      floorCode: floorCode,
      date: attDate,
      status: status,
      markedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setAttendanceRecords([...filtered, newRecord]);

    const typeMsg = status === 'PRESENT' ? 'success' : 'warning';
    addToast(
      `Attendance: ${status}`,
      `Marked ${resident.studentName} (${resident.regNo}) ${status} for ${attDate}!`,
      typeMsg
    );
  };

  // Filtered rooms calculation
  const filteredRooms = rooms.filter((room) => {
    const matchesFloor = selectedFloorCode === 'ALL' || room.floorCode === selectedFloorCode;
    const matchesSearch = room.roomNumber.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFloor && matchesSearch;
  });

  // Filtered residents calculation for Directory Tab
  const filteredResidents = residents.filter((res) => {
    const query = residentSearchQuery.toLowerCase();
    return (
      res.studentName.toLowerCase().includes(query) ||
      res.regNo.toLowerCase().includes(query) ||
      res.roomNumber.toLowerCase().includes(query) ||
      res.contactNumber.includes(query)
    );
  });

  // Attendance Tab Filtered Residents Calculation
  const totalAttResidents = residents.filter((res) => {
    const resRoom = rooms.find((r) => r.roomNumber === res.roomNumber);
    const matchesFloor = attFloorCode === 'ALL' || resRoom?.floorCode === attFloorCode;
    const matchesRoom = attRoomNumber === 'ALL' || res.roomNumber === attRoomNumber;
    const matchesStudent = attSelectedStudentId === 'ALL' || res.id === attSelectedStudentId;
    return matchesFloor && matchesRoom && matchesStudent;
  });

  const markedAttCount = totalAttResidents.filter((res) =>
    attendanceRecords.some((rec) => rec.residentId === res.id && rec.date === attDate)
  ).length;

  const pendingAttCount = totalAttResidents.length - markedAttCount;

  const attendanceFilteredResidents = totalAttResidents.filter((res) => {
    const isMarked = attendanceRecords.some(
      (rec) => rec.residentId === res.id && rec.date === attDate
    );
    if (attStatusFilter === 'PENDING') return !isMarked;
    if (attStatusFilter === 'MARKED') return isMarked;
    return true; // 'ALL'
  });

  // Absentees Tab Calculation
  const filteredAbsentees = attendanceRecords.filter((rec) => {
    if (rec.status !== 'ABSENT') return false;
    const matchDate = rec.date === absDate;
    const matchFloor = absFloorCode === 'ALL' || rec.floorCode === absFloorCode;
    const matchRoom = absRoomNumber === 'ALL' || rec.roomNumber === absRoomNumber;
    return matchDate && matchFloor && matchRoom;
  });

  // DOWNLOAD ABSENTEES PDF REPORT
  const handleDownloadAbsenteesPDF = () => {
    if (filteredAbsentees.length === 0) {
      addToast('No Absentees', 'There are no absentees recorded for the selected filter to download.', 'warning');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      addToast('Popup Blocked', 'Please allow popups to download the PDF report.', 'error');
      return;
    }

    const hostelName = user.hostelBlock || 'Krishna';
    const reportDate = absDate;
    const printTime = new Date().toLocaleString();

    const rowsHtml = filteredAbsentees
      .map((rec, index) => {
        const studentObj = residents.find((r) => r.id === rec.residentId);
        const photoSrc = studentObj?.photoUrl || '';
        const phone = studentObj?.contactNumber || 'N/A';
        const floorText = rec.floorCode === 'G' ? 'Ground Floor (G)' : `Floor ${rec.floorCode}`;

        return `
          <tr>
            <td style="text-align: center; font-weight: bold;">${index + 1}</td>
            <td style="text-align: center;">
              ${
                photoSrc
                  ? `<img src="${photoSrc}" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 2px solid #6366f1;" />`
                  : `<div style="width: 44px; height: 44px; border-radius: 50%; background: #6366f1; color: white; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 16px;">${rec.studentName.charAt(0)}</div>`
              }
            </td>
            <td><strong>${rec.studentName}</strong></td>
            <td><code>${rec.regNo}</code></td>
            <td>${phone}</td>
            <td><strong>Room ${rec.roomNumber}</strong> (${floorText})</td>
            <td style="text-align: center;">${rec.date}</td>
            <td style="text-align: center;"><span style="background: #ef4444; color: white; padding: 4px 10px; border-radius: 20px; font-weight: bold; font-size: 11px;">ABSENT</span></td>
          </tr>
        `;
      })
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Absentees_Report_${reportDate}</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: 'Inter', -apple-system, sans-serif; color: #0f172a; padding: 20px; background: #fff; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px; }
            .title { font-size: 22px; font-weight: 800; color: #4f46e5; text-transform: uppercase; margin: 0; }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
            .badge { background: #fee2e2; color: #991b1b; font-weight: bold; padding: 6px 12px; border-radius: 6px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #4f46e5; color: white; text-align: left; padding: 10px 12px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
            td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; vertical-align: middle; }
            tr:nth-child(even) { background: #f8fafc; }
            .footer { margin-top: 30px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 class="title">OFFICIAL HOSTEL ABSENTEE REPORT</h1>
              <div class="subtitle">Building Block: <strong>${hostelName}</strong> | Warden: <strong>${user.fullName}</strong></div>
            </div>
            <div class="badge">
              DATE: ${reportDate} | TOTAL ABSENTEES: ${filteredAbsentees.length}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 40px; text-align: center;">#</th>
                <th style="width: 70px; text-align: center;">Photo</th>
                <th>Student Name</th>
                <th>Reg No</th>
                <th>Contact Phone</th>
                <th>Room & Floor</th>
                <th style="text-align: center;">Date</th>
                <th style="text-align: center;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            Generated via HostelHaven Security Portal • Printed at ${printTime} • Authorized Campus Document
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    addToast('Report Ready', 'Opened printable PDF report window.', 'success');
  };

  return (
    <div style={{ width: '100%', maxWidth: '1280px', margin: '0 auto', padding: '1rem' }}>
      {/* Top Banner Header */}
      <div className="dashboard-header" style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: '1.4rem',
              fontWeight: 800,
              boxShadow: 'var(--shadow-glow)'
            }}
          >
            {user.fullName.charAt(0)}
          </div>
          <div>
            <div className="welcome-badge">
              <Sparkles size={13} /> {user.role.toUpperCase()} WORKSPACE
            </div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              Welcome back, {user.fullName}!
            </h1>
            <div style={{ display: 'flex', gap: '1rem', color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              <span>ID: <strong>{user.roleId}</strong></span>
              <span>•</span>
              <span>Hostel Block: <strong>{user.hostelBlock}</strong></span>
            </div>
          </div>
        </div>

        <button
          className="btn-secondary"
          onClick={() => {
            addToast('Logged Out', 'Session terminated safely.', 'info');
            onLogout();
          }}
          style={{ gap: '0.5rem' }}
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>

      {/* Main Layout Container: Left Sidebar + Right Main Content */}
      <div style={{ display: 'flex', gap: '1.75rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* LEFT SIDEBAR NAVIGATION MENU */}
        <aside
          style={{
            width: '270px',
            flexShrink: 0,
            background: 'var(--color-bg-glass-card)',
            border: '1px solid var(--color-border-glass)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.35rem',
            boxShadow: 'var(--shadow-glass)',
            backdropFilter: 'blur(24px)'
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-dim)', letterSpacing: '0.08em', marginBottom: '1rem', paddingLeft: '0.35rem' }}>
            Navigation
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {/* 1. Hostel Info Menu Item */}
            <button
              onClick={() => setActiveTab('hostel_info')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                border: activeTab === 'hostel_info' ? '1px solid var(--color-primary)' : '1px solid transparent',
                background: activeTab === 'hostel_info' ? 'var(--color-primary-light)' : 'transparent',
                color: activeTab === 'hostel_info' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                fontFamily: 'var(--font-heading)',
                fontWeight: activeTab === 'hostel_info' ? 700 : 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Building size={18} />
                <span>Hostel Info</span>
              </div>
              <span style={{ fontSize: '0.75rem', background: 'var(--color-bg-card)', border: '1px solid var(--color-border-glass)', padding: '0.15rem 0.55rem', borderRadius: 'var(--radius-full)', fontWeight: 600 }}>
                {rooms.length} Rms
              </span>
            </button>

            {/* 2. Residents Menu Item */}
            <button
              onClick={() => setActiveTab('residents')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                border: activeTab === 'residents' ? '1px solid #10b981' : '1px solid transparent',
                background: activeTab === 'residents' ? 'var(--color-accent-emerald-light)' : 'transparent',
                color: activeTab === 'residents' ? 'var(--color-accent-emerald)' : 'var(--color-text-muted)',
                fontFamily: 'var(--font-heading)',
                fontWeight: activeTab === 'residents' ? 700 : 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Users size={18} />
                <span>Residents</span>
              </div>
              <span style={{ fontSize: '0.75rem', background: 'var(--color-bg-card)', border: '1px solid var(--color-border-glass)', padding: '0.15rem 0.55rem', borderRadius: 'var(--radius-full)', fontWeight: 600 }}>
                {residents.length} Students
              </span>
            </button>

            {/* 3. Attendance Menu Item */}
            <button
              onClick={() => {
                setActiveTab('attendance');
                addToast('Attendance Portal', "Managing today's student residence attendance.", 'info');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                border: activeTab === 'attendance' ? '1px solid var(--color-primary)' : '1px solid transparent',
                background: activeTab === 'attendance' ? 'var(--color-primary-light)' : 'transparent',
                color: activeTab === 'attendance' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                fontFamily: 'var(--font-heading)',
                fontWeight: activeTab === 'attendance' ? 700 : 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CalendarCheck size={18} />
                <span>Attendance</span>
              </div>
              <ChevronRight size={16} />
            </button>

            {/* 4. Absentees Menu Item */}
            <button
              onClick={() => {
                setActiveTab('absentees');
                addToast('Absentees Roster', 'Viewing absentees report and PDF export.', 'info');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                border: activeTab === 'absentees' ? '1px solid #ef4444' : '1px solid transparent',
                background: activeTab === 'absentees' ? 'var(--color-accent-rose-light)' : 'transparent',
                color: activeTab === 'absentees' ? 'var(--color-accent-rose)' : 'var(--color-text-muted)',
                fontFamily: 'var(--font-heading)',
                fontWeight: activeTab === 'absentees' ? 700 : 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <UserX size={18} />
                <span>Absentees</span>
              </div>
              <span style={{ fontSize: '0.75rem', background: 'var(--color-accent-rose-light)', padding: '0.15rem 0.55rem', borderRadius: 'var(--radius-full)', color: '#ef4444', fontWeight: 700 }}>
                {filteredAbsentees.length} Absent
              </span>
            </button>
          </nav>

          {/* Sidebar Summary Card */}
          <div
            style={{
              marginTop: '2.5rem',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(6, 182, 212, 0.08))',
              border: '1px solid var(--color-border-glow)',
              fontSize: '0.8rem',
              color: 'var(--color-text-main)'
            }}
          >
            <div style={{ fontWeight: 800, marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-primary)' }}>
              <Info size={16} /> Campus Residence Overview
            </div>
            <div style={{ color: 'var(--color-text-muted)', fontWeight: 500, fontSize: '0.78rem' }}>
              {floors.length} Floors • {rooms.length} Rooms • {residents.length} Residents
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT DISPLAY AREA */}
        <main style={{ flex: 1, minWidth: '320px' }}>
          {/* TAB 1: HOSTEL INFO (FLOOR & ROOM MATRIX) */}
          {activeTab === 'hostel_info' && (
            <>
              {/* KPI Counters */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
                <div className="stat-card">
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Floors</div>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: '0.2rem' }}>
                    {floors.length} Floors
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)', marginTop: '0.2rem' }}>
                    {floors.length === 0 ? 'Click "Add Next Floor" to create Ground Floor (G)' : `Ground (G) to Floor ${floors.length - 1}`}
                  </div>
                </div>

                <div className="stat-card">
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Rooms</div>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-accent-cyan)', marginTop: '0.2rem' }}>
                    {rooms.length} Rooms
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)', marginTop: '0.2rem' }}>Total created rooms across all floors</div>
                </div>

                <div className="stat-card">
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Residents</div>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-accent-emerald)', marginTop: '0.2rem' }}>
                    {residents.length} Students
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)', marginTop: '0.2rem' }}>Assigned to hostel rooms</div>
                </div>
              </div>

              {/* Floor & Room Creator Controls Bar */}
              <div
                style={{
                  background: 'var(--color-bg-glass-card)',
                  border: '1px solid var(--color-border-glass)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  backdropFilter: 'blur(24px)',
                  marginBottom: '1.75rem',
                  boxShadow: 'var(--shadow-glass)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.4rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.3rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <Layers size={22} style={{ color: 'var(--color-primary)' }} />
                      Hostel Building Floor Matrix
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                      Assign floors starting from G (Ground), then 1, 2, 3... and create rooms.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.85rem' }}>
                    <button
                      className="btn-secondary"
                      onClick={handleAddNextFloor}
                      style={{ padding: '0.7rem 1.1rem', fontSize: '0.88rem', fontWeight: 700, borderColor: 'var(--color-primary)' }}
                    >
                      <Plus size={16} style={{ color: 'var(--color-primary)' }} />
                      Add Next Floor ({floors.length === 0 ? 'G' : `Floor ${floors.length}`})
                    </button>

                    <button
                      className="btn-primary"
                      onClick={() => handleOpenAddRoomModal()}
                      style={{ padding: '0.7rem 1.35rem', fontSize: '0.88rem', width: 'auto' }}
                    >
                      <Plus size={18} />
                      Add Room
                    </button>
                  </div>
                </div>

                {/* Floor Selection Tabs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', overflowX: 'auto', paddingBottom: '0.5rem', borderBottom: '1px solid var(--color-border-glass)' }}>
                  <button
                    onClick={() => setSelectedFloorCode('ALL')}
                    style={{
                      padding: '0.55rem 1.1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: selectedFloorCode === 'ALL' ? 'var(--color-primary)' : 'var(--color-border-glass)',
                      background: selectedFloorCode === 'ALL' ? 'var(--color-primary-light)' : 'var(--color-bg-card)',
                      color: selectedFloorCode === 'ALL' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    🏢 All Floors ({rooms.length} Rooms)
                  </button>

                  {floors.map((fl) => {
                    const count = rooms.filter((r) => r.floorCode === fl.code).length;
                    const isSelected = selectedFloorCode === fl.code;
                    return (
                      <button
                        key={fl.code}
                        onClick={() => setSelectedFloorCode(fl.code)}
                        style={{
                          padding: '0.55rem 1.1rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid',
                          borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border-glass)',
                          background: isSelected ? 'var(--color-primary-light)' : 'var(--color-bg-card)',
                          color: isSelected ? 'var(--color-primary)' : 'var(--color-text-muted)',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <span>{fl.name}</span>
                        <span
                          style={{
                            background: 'rgba(99, 102, 241, 0.15)',
                            padding: '0.1rem 0.5rem',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.75rem'
                          }}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Bar */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.1rem' }}>
                  <div style={{ position: 'relative', minWidth: 260 }}>
                    <Search size={16} className="input-icon" />
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '2.8rem', padding: '0.55rem 1.1rem 0.55rem 2.8rem', fontSize: '0.88rem' }}
                      placeholder="Search room number..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Room Display Cards Grid */}
              <div className="dashboard-grid">
                {filteredRooms.length === 0 ? (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      textAlign: 'center',
                      padding: '4rem 2rem',
                      background: 'var(--color-bg-glass-card)',
                      border: '1px dashed var(--color-border-glass)',
                      borderRadius: 'var(--radius-lg)'
                    }}
                  >
                    <DoorOpen size={52} style={{ color: 'var(--color-text-dim)', marginBottom: '0.85rem' }} />
                    <h4 style={{ fontSize: '1.25rem', fontWeight: 800 }}>No Rooms Created Yet</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
                      Click <strong>"Add Room"</strong> to create a room for your hostel floor.
                    </p>
                  </div>
                ) : (
                  filteredRooms.map((room) => {
                    const roomResidents = residents.filter((res) => res.roomNumber === room.roomNumber);
                    const isFull = roomResidents.length >= (room.maxCapacity || 2);

                    return (
                      <div key={room.id} className="stat-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '0.2rem 0.7rem',
                                borderRadius: 'var(--radius-full)',
                                background: 'var(--color-primary-light)',
                                color: 'var(--color-primary)'
                              }}
                            >
                              {room.floorCode === 'G' ? 'Ground Floor (G)' : `Floor ${room.floorCode}`}
                            </span>

                            {/* Room Capacity Status Pill Badge */}
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.65rem',
                                borderRadius: 'var(--radius-full)',
                                background: isFull
                                  ? 'var(--color-accent-rose-light)'
                                  : roomResidents.length > 0
                                  ? 'var(--color-accent-amber-light)'
                                  : 'var(--color-accent-emerald-light)',
                                color: isFull ? 'var(--color-accent-rose)' : roomResidents.length > 0 ? 'var(--color-accent-amber)' : 'var(--color-accent-emerald)',
                                border: '1px solid',
                                borderColor: isFull
                                  ? 'rgba(239, 68, 68, 0.3)'
                                  : roomResidents.length > 0
                                  ? 'rgba(245, 158, 11, 0.3)'
                                  : 'rgba(16, 185, 129, 0.3)'
                              }}
                            >
                              {isFull ? `FULL (${roomResidents.length}/${room.maxCapacity})` : `${roomResidents.length}/${room.maxCapacity} CAPACITY`}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.6rem' }}>
                            <div
                              style={{
                                width: 48,
                                height: 48,
                                borderRadius: 'var(--radius-md)',
                                background: isFull ? 'var(--color-accent-rose-light)' : 'var(--color-accent-emerald-light)',
                                color: isFull ? 'var(--color-accent-rose)' : 'var(--color-accent-emerald)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <DoorOpen size={26} />
                            </div>
                            <div>
                              <h3 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Room {room.roomNumber}</h3>
                              <div style={{ fontSize: '0.8rem', color: isFull ? 'var(--color-accent-rose)' : roomResidents.length > 0 ? 'var(--color-accent-amber)' : 'var(--color-accent-emerald)', fontWeight: 600 }}>
                                {isFull
                                  ? `Max Capacity Reached (${room.maxCapacity} Students)`
                                  : `${roomResidents.length} of ${room.maxCapacity} Spot(s) Filled`}
                              </div>
                            </div>
                          </div>

                          {/* Assigned Residents Preview */}
                          {roomResidents.length > 0 && (
                            <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--color-bg-card-subtle)', border: '1px solid var(--color-border-glass)' }}>
                              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-dim)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Assigned Students ({roomResidents.length}/{room.maxCapacity})
                              </div>
                              {roomResidents.map((res) => (
                                <div key={res.id} style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--color-text-main)', marginBottom: '0.25rem' }}>
                                  <User size={13} style={{ color: 'var(--color-primary)' }} />
                                  <strong>{res.studentName}</strong> ({res.regNo})
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div style={{ marginTop: '1.4rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border-glass)', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            className="btn-secondary"
                            style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: 'var(--color-accent-rose)' }}
                            onClick={() => handleDeleteRoom(room.id, room.roomNumber)}
                            title="Delete Room"
                          >
                            <Trash2 size={14} /> Delete Room
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* TAB 2: RESIDENTS MANAGEMENT & STUDENT ASSIGNMENT */}
          {activeTab === 'residents' && (
            <>
              {/* Residents Top Action Bar */}
              <div
                style={{
                  background: 'var(--color-bg-glass-card)',
                  border: '1px solid var(--color-border-glass)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  backdropFilter: 'blur(24px)',
                  marginBottom: '1.75rem',
                  boxShadow: 'var(--shadow-glass)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <Users size={24} style={{ color: 'var(--color-primary)' }} />
                      Student Resident Directory
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                      Assign students with Name, Reg No, Contact Number, Room No, and Photo.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', minWidth: 240 }}>
                      <Search size={16} className="input-icon" />
                      <input
                        type="text"
                        className="form-input"
                        style={{ paddingLeft: '2.8rem', padding: '0.55rem 1.1rem 0.55rem 2.8rem', fontSize: '0.88rem' }}
                        placeholder="Search student or Reg No..."
                        value={residentSearchQuery}
                        onChange={(e) => setResidentSearchQuery(e.target.value)}
                      />
                    </div>

                    {/* Hidden CSV File Input */}
                    <input
                      type="file"
                      ref={csvFileInputRef}
                      accept=".csv"
                      onChange={handleCSVFileUpload}
                      style={{ display: 'none' }}
                    />

                    <button
                      className="btn-secondary"
                      onClick={() => downloadSampleCSVTemplate()}
                      title="Download sample CSV template format"
                      style={{ padding: '0.7rem 0.9rem', fontSize: '0.82rem', fontWeight: 600 }}
                    >
                      <FileSpreadsheet size={16} />
                      CSV Template
                    </button>

                    <button
                      className="btn-primary"
                      onClick={() => csvFileInputRef.current?.click()}
                      style={{ padding: '0.7rem 1.1rem', fontSize: '0.88rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', width: 'auto' }}
                    >
                      <Upload size={18} />
                      Bulk Import CSV
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={() => {
                        const success = exportResidentsToCSV(residents, user.hostelBlock);
                        if (success) {
                          addToast('CSV Exported', `Exported ${residents.length} student records to CSV!`, 'success');
                        } else {
                          addToast('No Data', 'No student residents available to export.', 'warning');
                        }
                      }}
                      style={{ padding: '0.7rem 1.1rem', fontSize: '0.88rem', fontWeight: 700, borderColor: '#10b981', color: '#10b981' }}
                    >
                      <Download size={18} />
                      Export CSV
                    </button>

                    <button
                      className="btn-primary"
                      onClick={handleOpenAddResidentModal}
                      style={{ padding: '0.7rem 1.35rem', fontSize: '0.88rem', width: 'auto' }}
                    >
                      <Plus size={18} />
                      Add Single Student
                    </button>
                  </div>
                </div>
              </div>

              {/* Residents Cards Display Grid */}
              <div className="dashboard-grid">
                {filteredResidents.length === 0 ? (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      textAlign: 'center',
                      padding: '4rem 2rem',
                      background: 'var(--color-bg-glass-card)',
                      border: '1px dashed var(--color-border-glass)',
                      borderRadius: 'var(--radius-lg)'
                    }}
                  >
                    <Users size={52} style={{ color: 'var(--color-text-dim)', marginBottom: '0.85rem' }} />
                    <h4 style={{ fontSize: '1.25rem', fontWeight: 800 }}>No Residents Assigned Yet</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.3rem', marginBottom: '1.4rem' }}>
                      Click <strong>"Add Student Resident"</strong> to assign a student to a room with photo and details.
                    </p>
                    <button
                      className="btn-primary"
                      onClick={handleOpenAddResidentModal}
                      style={{ width: 'auto', margin: '0 auto' }}
                    >
                      <Plus size={18} /> Add Student Resident Now
                    </button>
                  </div>
                ) : (
                  filteredResidents.map((res) => (
                    <div key={res.id} className="stat-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', marginBottom: '1.1rem' }}>
                          {/* Student Photo Display */}
                          {res.photoUrl ? (
                            <img
                              src={res.photoUrl}
                              alt={res.studentName}
                              style={{
                                width: 68,
                                height: 68,
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '3px solid var(--color-primary)',
                                boxShadow: 'var(--shadow-glow)'
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 68,
                                height: 68,
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.6rem',
                                fontWeight: 800,
                                boxShadow: 'var(--shadow-glow)'
                              }}
                            >
                              {res.studentName.charAt(0)}
                            </div>
                          )}

                          <div>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.65rem',
                                borderRadius: 'var(--radius-full)',
                                background: 'var(--color-accent-emerald-light)',
                                color: 'var(--color-accent-emerald)',
                                border: '1px solid rgba(16, 185, 129, 0.3)'
                              }}
                            >
                              ALLOCATED TO ROOM {res.roomNumber}
                            </span>
                            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.25rem' }}>
                              {res.studentName}
                            </h3>
                            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                              Assigned {res.assignedAt}
                            </div>
                          </div>
                        </div>

                        {/* Resident Details List */}
                        <div style={{ background: 'var(--color-bg-card-subtle)', borderRadius: 'var(--radius-sm)', padding: '0.9rem', border: '1px solid var(--color-border-glass)', fontSize: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.45rem' }}>
                            <Hash size={15} style={{ color: 'var(--color-primary)' }} />
                            <span>Reg No:</span>
                            <strong style={{ color: 'var(--color-text-main)' }}>{res.regNo}</strong>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.45rem' }}>
                            <Phone size={15} style={{ color: 'var(--color-accent-cyan)' }} />
                            <span>Contact:</span>
                            <strong style={{ color: 'var(--color-text-main)' }}>{res.contactNumber}</strong>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                            <DoorOpen size={15} style={{ color: 'var(--color-accent-emerald)' }} />
                            <span>Room No:</span>
                            <strong style={{ color: 'var(--color-accent-emerald)' }}>Room {res.roomNumber}</strong>
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: '1.4rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border-glass)', display: 'flex', justifyContent: 'space-between', gap: '0.6rem' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: 'var(--color-accent-cyan)', borderColor: 'rgba(6, 182, 212, 0.35)' }}
                          onClick={() => handleOpenEditResidentModal(res)}
                        >
                          <Pencil size={14} /> Edit Details & Photo
                        </button>

                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: 'var(--color-accent-rose)' }}
                          onClick={() => handleDeleteResident(res.id, res.studentName)}
                        >
                          <Trash2 size={14} /> Unassign
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* TAB 3: ATTENDANCE SYSTEM */}
          {activeTab === 'attendance' && (
            <>
              {/* Attendance Filter & Selector Control Bar */}
              <div
                style={{
                  background: 'var(--color-bg-glass-card)',
                  border: '1px solid var(--color-border-glass)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  backdropFilter: 'blur(24px)',
                  marginBottom: '1.75rem',
                  boxShadow: 'var(--shadow-glass)'
                }}
              >
                <div style={{ marginBottom: '1.4rem' }}>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <CalendarCheck size={24} style={{ color: 'var(--color-primary)' }} />
                    Daily Attendance Management
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                    Select Floor, Room, Date, and Student to view student photo and mark Present or Absent for today.
                  </p>
                </div>

                {/* Grid Selector Controls: Floor, Room, Date, Student */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.1rem' }}>
                  {/* Selector 1: Floor */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">1. Select Floor</label>
                    <div className="input-wrapper">
                      <Layers size={16} className="input-icon" />
                      <select
                        className="form-select"
                        value={attFloorCode}
                        onChange={(e) => {
                          setAttFloorCode(e.target.value);
                          setAttRoomNumber('ALL');
                          setAttSelectedStudentId('ALL');
                        }}
                      >
                        <option value="ALL">🏢 All Floors</option>
                        {floors.map((fl) => (
                          <option key={fl.code} value={fl.code}>
                            {fl.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Selector 2: Room */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">2. Select Room</label>
                    <div className="input-wrapper">
                      <DoorOpen size={16} className="input-icon" />
                      <select
                        className="form-select"
                        value={attRoomNumber}
                        onChange={(e) => {
                          setAttRoomNumber(e.target.value);
                          setAttSelectedStudentId('ALL');
                        }}
                      >
                        <option value="ALL">🚪 All Rooms</option>
                        {rooms
                          .filter((r) => attFloorCode === 'ALL' || r.floorCode === attFloorCode)
                          .map((rm) => (
                            <option key={rm.id} value={rm.roomNumber}>
                              Room {rm.roomNumber} (Floor {rm.floorCode})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Selector 3: Date (Locked to Today) */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      3. Date <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 800, background: 'var(--color-accent-emerald-light)', padding: '0.1rem 0.5rem', borderRadius: 'var(--radius-full)' }}>🔒 TODAY ONLY</span>
                    </label>
                    <div className="input-wrapper">
                      <Calendar size={16} className="input-icon" style={{ color: 'var(--color-primary)' }} />
                      <input
                        type="date"
                        className="form-input"
                        value={attDate}
                        readOnly
                        disabled
                        style={{
                          cursor: 'not-allowed',
                          opacity: 0.85,
                          background: 'var(--color-bg-card)',
                          fontWeight: 700,
                          color: 'var(--color-text-main)'
                        }}
                      />
                    </div>
                  </div>

                  {/* Selector 4: Select Student */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">4. Select Student</label>
                    <div className="input-wrapper">
                      <User size={16} className="input-icon" />
                      <select
                        className="form-select"
                        value={attSelectedStudentId}
                        onChange={(e) => setAttSelectedStudentId(e.target.value)}
                      >
                        <option value="ALL">👥 All Room Students</option>
                        {residents
                          .filter((res) => {
                            const rm = rooms.find((r) => r.roomNumber === res.roomNumber);
                            const matchFl = attFloorCode === 'ALL' || rm?.floorCode === attFloorCode;
                            const matchRm = attRoomNumber === 'ALL' || res.roomNumber === attRoomNumber;
                            return matchFl && matchRm;
                          })
                          .map((res) => (
                            <option key={res.id} value={res.id}>
                              {res.studentName} ({res.regNo})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Roll-Call Status Mode Selector Tabs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '1.4rem', paddingTop: '1.1rem', borderTop: '1px solid var(--color-border-glass)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setAttStatusFilter('PENDING')}
                    style={{
                      padding: '0.55rem 1.1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: attStatusFilter === 'PENDING' ? 'var(--color-accent-amber)' : 'var(--color-border-glass)',
                      background: attStatusFilter === 'PENDING' ? 'var(--color-accent-amber-light)' : 'var(--color-bg-card)',
                      color: attStatusFilter === 'PENDING' ? 'var(--color-accent-amber)' : 'var(--color-text-muted)',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem'
                    }}
                  >
                    <Clock size={16} />
                    <span>Pending Roll-Call ({pendingAttCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttStatusFilter('MARKED')}
                    style={{
                      padding: '0.55rem 1.1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: attStatusFilter === 'MARKED' ? 'var(--color-accent-emerald)' : 'var(--color-border-glass)',
                      background: attStatusFilter === 'MARKED' ? 'var(--color-accent-emerald-light)' : 'var(--color-bg-card)',
                      color: attStatusFilter === 'MARKED' ? 'var(--color-accent-emerald)' : 'var(--color-text-muted)',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>Marked Today ({markedAttCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttStatusFilter('ALL')}
                    style={{
                      padding: '0.55rem 1.1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: attStatusFilter === 'ALL' ? 'var(--color-primary)' : 'var(--color-border-glass)',
                      background: attStatusFilter === 'ALL' ? 'var(--color-primary-light)' : 'var(--color-bg-card)',
                      color: attStatusFilter === 'ALL' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem'
                    }}
                  >
                    <Users size={16} />
                    <span>All Students ({totalAttResidents.length})</span>
                  </button>
                </div>
              </div>

              {/* Attendance Roster Display Grid */}
              <div className="dashboard-grid">
                {attendanceFilteredResidents.length === 0 ? (
                  attStatusFilter === 'PENDING' && totalAttResidents.length > 0 && pendingAttCount === 0 ? (
                    <div
                      style={{
                        gridColumn: '1 / -1',
                        textAlign: 'center',
                        padding: '4rem 2rem',
                        background: 'var(--color-accent-emerald-light)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        borderRadius: 'var(--radius-lg)'
                      }}
                    >
                      <CheckCircle2 size={56} style={{ color: '#10b981', marginBottom: '0.85rem', display: 'inline-block' }} />
                      <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>
                        🎉 All Roll-Call Complete for Today!
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.35rem', marginBottom: '1.4rem' }}>
                        All {markedAttCount} students in the selected criteria have been marked for {attDate}.
                      </p>
                      <button
                        className="btn-secondary"
                        onClick={() => setAttStatusFilter('MARKED')}
                        style={{ borderColor: '#10b981', color: '#10b981', width: 'auto', margin: '0 auto' }}
                      >
                        View Marked Students ({markedAttCount})
                      </button>
                    </div>
                  ) : (
                    <div
                      style={{
                        gridColumn: '1 / -1',
                        textAlign: 'center',
                        padding: '4rem 2rem',
                        background: 'var(--color-bg-glass-card)',
                        border: '1px dashed var(--color-border-glass)',
                        borderRadius: 'var(--radius-lg)'
                      }}
                    >
                      <CalendarCheck size={52} style={{ color: 'var(--color-text-dim)', marginBottom: '0.85rem' }} />
                      <h4 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                        {attStatusFilter === 'MARKED'
                          ? 'No Students Marked Yet Today'
                          : totalAttResidents.length === 0
                          ? 'No Student Residents Found'
                          : 'No Pending Students Left'}
                      </h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
                        {attStatusFilter === 'MARKED'
                          ? 'Mark students Present or Absent to view them here.'
                          : totalAttResidents.length === 0
                          ? 'Assign students under the Residents tab to mark daily attendance.'
                          : 'All students for this criteria have been marked for today!'}
                      </p>
                    </div>
                  )
                ) : (
                  attendanceFilteredResidents.map((res) => {
                    const resRoom = rooms.find((r) => r.roomNumber === res.roomNumber);
                    const floorName = resRoom?.floorCode === 'G' ? 'Ground Floor (G)' : `Floor ${resRoom?.floorCode || 'G'}`;

                    const existingRecord = attendanceRecords.find(
                      (rec) => rec.residentId === res.id && rec.date === attDate
                    );

                    const status = existingRecord?.status || 'PENDING';

                    return (
                      <div
                        key={res.id}
                        className="stat-card"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          border: status === 'PRESENT'
                            ? '1px solid rgba(16, 185, 129, 0.4)'
                            : status === 'ABSENT'
                            ? '1px solid rgba(239, 68, 68, 0.4)'
                            : '1px solid var(--color-border-glass)'
                        }}
                      >
                        <div>
                          {/* Student Header & Photo */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', marginBottom: '1.1rem' }}>
                            {res.photoUrl ? (
                              <img
                                src={res.photoUrl}
                                alt={res.studentName}
                                style={{
                                  width: 72,
                                  height: 72,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: '3px solid var(--color-primary)',
                                  boxShadow: 'var(--shadow-glow)'
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: 72,
                                  height: 72,
                                  borderRadius: '50%',
                                  background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.75rem',
                                  fontWeight: 800,
                                  boxShadow: 'var(--shadow-glow)'
                                }}
                              >
                                {res.studentName.charAt(0)}
                              </div>
                            )}

                            <div>
                              {/* Status Badge */}
                              <span
                                style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  padding: '0.2rem 0.7rem',
                                  borderRadius: 'var(--radius-full)',
                                  background: status === 'PRESENT'
                                    ? 'var(--color-accent-emerald-light)'
                                    : status === 'ABSENT'
                                    ? 'var(--color-accent-rose-light)'
                                    : 'var(--color-primary-light)',
                                  color: status === 'PRESENT'
                                    ? 'var(--color-accent-emerald)'
                                    : status === 'ABSENT'
                                    ? 'var(--color-accent-rose)'
                                    : 'var(--color-primary)',
                                  border: '1px solid',
                                  borderColor: status === 'PRESENT'
                                    ? 'rgba(16, 185, 129, 0.3)'
                                    : status === 'ABSENT'
                                    ? 'rgba(239, 68, 68, 0.3)'
                                    : 'rgba(99, 102, 241, 0.3)'
                                }}
                              >
                                {status === 'PRESENT' ? '✅ PRESENT' : status === 'ABSENT' ? '❌ ABSENT' : '⏳ PENDING'}
                              </span>

                              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.25rem' }}>
                                {res.studentName}
                              </h3>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                                Date: <strong>{attDate}</strong> {existingRecord ? `• ${existingRecord.markedAt}` : ''}
                              </div>
                            </div>
                          </div>

                          {/* Student Details Summary Box */}
                          <div style={{ background: 'var(--color-bg-card-subtle)', borderRadius: 'var(--radius-sm)', padding: '0.9rem', border: '1px solid var(--color-border-glass)', fontSize: '0.85rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.4rem' }}>
                              <Hash size={15} style={{ color: 'var(--color-primary)' }} />
                              <span>Reg No:</span>
                              <strong style={{ color: 'var(--color-text-main)' }}>{res.regNo}</strong>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.4rem' }}>
                              <Phone size={15} style={{ color: 'var(--color-accent-cyan)' }} />
                              <span>Contact:</span>
                              <strong style={{ color: 'var(--color-text-main)' }}>{res.contactNumber}</strong>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                              <DoorOpen size={15} style={{ color: 'var(--color-accent-emerald)' }} />
                              <span>Room & Floor:</span>
                              <strong style={{ color: 'var(--color-accent-emerald)' }}>Room {res.roomNumber} ({floorName})</strong>
                            </div>
                          </div>
                        </div>

                        {/* Attendance Action Controls */}
                        {existingRecord ? (
                          <div
                            style={{
                              marginTop: '1.4rem',
                              paddingTop: '0.85rem',
                              borderTop: '1px solid var(--color-border-glass)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '0.82rem'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: existingRecord.status === 'PRESENT' ? 'var(--color-accent-emerald)' : 'var(--color-accent-rose)', fontWeight: 700 }}>
                              {existingRecord.status === 'PRESENT' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                              <span>Record Locked • {existingRecord.status}</span>
                            </div>

                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', border: '1px solid var(--color-border-glass)' }}
                              onClick={() => {
                                const newStatus = existingRecord.status === 'PRESENT' ? 'ABSENT' : 'PRESENT';
                                setConfirmMarkModal({ resident: res, status: newStatus });
                              }}
                            >
                              Change Status
                            </button>
                          </div>
                        ) : (
                          <div style={{ marginTop: '1.4rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border-glass)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <button
                              type="button"
                              onClick={() => setConfirmMarkModal({ resident: res, status: 'PRESENT' })}
                              style={{
                                padding: '0.65rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid #10b981',
                                background: 'var(--color-accent-emerald-light)',
                                color: '#10b981',
                                fontWeight: 700,
                                fontSize: '0.88rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.4rem',
                                transition: 'var(--transition-smooth)'
                              }}
                            >
                              <CheckCircle2 size={16} /> Present
                            </button>

                            <button
                              type="button"
                              onClick={() => setConfirmMarkModal({ resident: res, status: 'ABSENT' })}
                              style={{
                                padding: '0.65rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid #ef4444',
                                background: 'var(--color-accent-rose-light)',
                                color: '#ef4444',
                                fontWeight: 700,
                                fontSize: '0.88rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.4rem',
                                transition: 'var(--transition-smooth)'
                              }}
                            >
                              <XCircle size={16} /> Absent
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* TAB 4: ABSENTEES ROSTER & PDF EXPORT */}
          {activeTab === 'absentees' && (
            <>
              {/* Absentees Controls Header */}
              <div
                style={{
                  background: 'var(--color-bg-glass-card)',
                  border: '1px solid var(--color-border-glass)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  backdropFilter: 'blur(24px)',
                  marginBottom: '1.75rem',
                  boxShadow: 'var(--shadow-glass)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.4rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <UserX size={24} style={{ color: 'var(--color-accent-rose)' }} />
                      Absentees Roster & PDF Export
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                      Select Floor, Room, and Date to view absent students with photo and download PDF report.
                    </p>
                  </div>

                  <button
                    className="btn-primary"
                    onClick={handleDownloadAbsenteesPDF}
                    style={{ padding: '0.7rem 1.35rem', fontSize: '0.88rem', width: 'auto', background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}
                  >
                    <Download size={18} /> Download Absentees Report (PDF)
                  </button>
                </div>

                {/* Absentees Selector Bar: Floor, Room, Select Date */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem' }}>
                  {/* Selector 1: Floor */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Select Floor</label>
                    <div className="input-wrapper">
                      <Layers size={16} className="input-icon" />
                      <select
                        className="form-select"
                        value={absFloorCode}
                        onChange={(e) => {
                          setAbsFloorCode(e.target.value);
                          setAbsRoomNumber('ALL');
                        }}
                      >
                        <option value="ALL">🏢 All Floors</option>
                        {floors.map((fl) => (
                          <option key={fl.code} value={fl.code}>
                            {fl.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Selector 2: Room */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Select Room</label>
                    <div className="input-wrapper">
                      <DoorOpen size={16} className="input-icon" />
                      <select
                        className="form-select"
                        value={absRoomNumber}
                        onChange={(e) => setAbsRoomNumber(e.target.value)}
                      >
                        <option value="ALL">🚪 All Rooms</option>
                        {rooms
                          .filter((r) => absFloorCode === 'ALL' || r.floorCode === absFloorCode)
                          .map((rm) => (
                            <option key={rm.id} value={rm.roomNumber}>
                              Room {rm.roomNumber} (Floor {rm.floorCode})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Selector 3: Select Date */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Select Date for Absentees Report</label>
                    <div className="input-wrapper">
                      <Calendar size={16} className="input-icon" style={{ color: 'var(--color-accent-rose)' }} />
                      <input
                        type="date"
                        className="form-input"
                        value={absDate}
                        onChange={(e) => setAbsDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Absentees Cards Display Grid */}
              <div className="dashboard-grid">
                {filteredAbsentees.length === 0 ? (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      textAlign: 'center',
                      padding: '4rem 2rem',
                      background: 'var(--color-bg-glass-card)',
                      border: '1px dashed var(--color-border-glass)',
                      borderRadius: 'var(--radius-lg)'
                    }}
                  >
                    <CheckCircle2 size={52} style={{ color: '#10b981', marginBottom: '0.85rem' }} />
                    <h4 style={{ fontSize: '1.25rem', fontWeight: 800 }}>No Absentees Recorded for {absDate}</h4>
                    <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
                      All students are present or no absentees marked under the current filter on this date.
                    </p>
                  </div>
                ) : (
                  filteredAbsentees.map((rec) => {
                    const studentObj = residents.find((r) => r.id === rec.residentId);
                    const photo = studentObj?.photoUrl;
                    const phone = studentObj?.contactNumber || 'N/A';
                    const floorText = rec.floorCode === 'G' ? 'Ground Floor (G)' : `Floor ${rec.floorCode}`;

                    return (
                      <div key={rec.id} className="stat-card" style={{ border: '1px solid rgba(239, 68, 68, 0.4)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', marginBottom: '1.1rem' }}>
                            {photo ? (
                              <img
                                src={photo}
                                alt={rec.studentName}
                                style={{
                                  width: 72,
                                  height: 72,
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: '3px solid #ef4444',
                                  boxShadow: '0 4px 15px rgba(239, 68, 68, 0.35)'
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: 72,
                                  height: 72,
                                  borderRadius: '50%',
                                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.75rem',
                                  fontWeight: 800,
                                  boxShadow: '0 4px 15px rgba(239, 68, 68, 0.35)'
                                }}
                              >
                                {rec.studentName.charAt(0)}
                              </div>
                            )}

                            <div>
                              <span
                                style={{
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  padding: '0.2rem 0.7rem',
                                  borderRadius: 'var(--radius-full)',
                                  background: 'var(--color-accent-rose-light)',
                                  color: '#ef4444',
                                  border: '1px solid rgba(239, 68, 68, 0.3)'
                                }}
                              >
                                ❌ ABSENT ON {rec.date}
                              </span>
                              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.25rem' }}>
                                {rec.studentName}
                              </h3>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                                Marked at {rec.markedAt}
                              </div>
                            </div>
                          </div>

                          <div style={{ background: 'var(--color-bg-card-subtle)', borderRadius: 'var(--radius-sm)', padding: '0.9rem', border: '1px solid var(--color-border-glass)', fontSize: '0.85rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.4rem' }}>
                              <Hash size={15} style={{ color: 'var(--color-primary)' }} />
                              <span>Reg No:</span>
                              <strong style={{ color: 'var(--color-text-main)' }}>{rec.regNo}</strong>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.4rem' }}>
                              <Phone size={15} style={{ color: 'var(--color-accent-cyan)' }} />
                              <span>Contact Phone:</span>
                              <strong style={{ color: 'var(--color-text-main)' }}>{phone}</strong>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                              <DoorOpen size={15} style={{ color: '#ef4444' }} />
                              <span>Room & Floor:</span>
                              <strong style={{ color: '#ef4444' }}>Room {rec.roomNumber} ({floorText})</strong>
                            </div>
                          </div>
                        </div>

                        <div style={{ marginTop: '1.4rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border-glass)', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                            onClick={() => {
                              handleMarkAttendance(studentObj || { id: rec.residentId, studentName: rec.studentName, regNo: rec.regNo, contactNumber: phone, roomNumber: rec.roomNumber, assignedAt: '' }, 'PRESENT');
                            }}
                          >
                            <CheckCircle2 size={14} /> Change to Present
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* MODAL 1: CREATE ROOM MODAL */}
      {isAddRoomModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.4rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Create New Room</h3>
              <button onClick={() => setIsAddRoomModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom}>
              <div className="form-group">
                <label className="form-label" htmlFor="modal-select-floor">Target Floor</label>
                <select
                  id="modal-select-floor"
                  className="form-select"
                  style={{ paddingLeft: '1rem' }}
                  value={newRoomFloor}
                  onChange={(e) => handleFloorChangeInModal(e.target.value)}
                >
                  {floors.map((fl) => (
                    <option key={fl.code} value={fl.code}>
                      {fl.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="modal-room-number">Room Number (Auto-Incremented)</label>
                <div className="input-wrapper">
                  <DoorOpen size={18} className="input-icon" />
                  <input
                    id="modal-room-number"
                    type="text"
                    className="form-input"
                    placeholder="e.g. G-01 or 101"
                    value={newRoomNumber}
                    onChange={(e) => setNewRoomNumber(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
              </div>

              {/* Maximum Room Capacity Field */}
              <div className="form-group">
                <label className="form-label" htmlFor="modal-room-max-capacity">Maximum Room Capacity (Max Students)</label>
                <div className="input-wrapper">
                  <Users size={18} className="input-icon" />
                  <input
                    id="modal-room-max-capacity"
                    type="number"
                    min="1"
                    max="500"
                    className="form-input"
                    placeholder="e.g. 2, 4, 10, 20..."
                    value={newRoomMaxCapacity}
                    onChange={(e) => setNewRoomMaxCapacity(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    required
                  />
                </div>
              </div>

              <div className="form-actions-row">
                <button type="button" className="btn-secondary" onClick={() => setIsAddRoomModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  <span>Create Room</span>
                  <Check size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD / EDIT STUDENT RESIDENT MODAL */}
      {isAddResidentModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.4rem' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                {editingResidentId ? 'Edit Student Resident Details' : 'Add & Assign Student Resident'}
              </h3>
              <button onClick={() => setIsAddResidentModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAssignStudentSubmit}>
              {/* Photo Upload Area */}
              <div style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  {studentPhoto ? (
                    <img
                      src={studentPhoto}
                      alt="Student Preview"
                      style={{
                        width: 86,
                        height: 86,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '3px solid var(--color-primary)',
                        boxShadow: 'var(--shadow-glow)'
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 86,
                        height: 86,
                        borderRadius: '50%',
                        background: 'var(--color-bg-card)',
                        border: '2px dashed var(--color-border-glass)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-text-muted)'
                      }}
                    >
                      <Camera size={28} />
                      <span style={{ fontSize: '0.7rem', marginTop: '0.2rem' }}>Upload Photo</span>
                    </div>
                  )}

                  <label
                    htmlFor="student-photo-file"
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      background: 'var(--color-primary)',
                      color: '#fff',
                      borderRadius: '50%',
                      padding: '0.45rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Choose Photo File"
                  >
                    <Camera size={14} />
                    <input
                      id="student-photo-file"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-dim)', marginTop: '0.45rem' }}>
                  Click camera icon to upload student passport photo
                </div>
              </div>

              {/* Field 1: Student Name */}
              <div className="form-group">
                <label className="form-label" htmlFor="res-studentName">Student Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    id="res-studentName"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Alex Rivera"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
              </div>

              {/* Field 2: Register Number (Reg No) */}
              <div className="form-group">
                <label className="form-label" htmlFor="res-regNo">Register Number (Reg No)</label>
                <div className="input-wrapper">
                  <Hash size={18} className="input-icon" />
                  <input
                    id="res-regNo"
                    type="text"
                    className="form-input"
                    placeholder="e.g. 2026-CS-104"
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Field 3: Contact Phone Number */}
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label" htmlFor="res-contact">Contact Phone Number (10 Digits)</label>
                  <span style={{ fontSize: '0.75rem', color: contactNumber.length === 10 ? '#10b981' : 'var(--color-text-dim)', fontWeight: 600 }}>
                    {contactNumber.length}/10 digits
                  </span>
                </div>
                <div className="input-wrapper">
                  <Phone size={18} className="input-icon" />
                  <input
                    id="res-contact"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. 9876543210"
                    maxLength={10}
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    required
                  />
                </div>
              </div>

              {/* Field 4: Target Room No */}
              <div className="form-group">
                <label className="form-label" htmlFor="res-roomNo">Assign to Room Number</label>
                <div className="input-wrapper">
                  <DoorOpen size={18} className="input-icon" />
                  <select
                    id="res-roomNo"
                    className="form-select"
                    value={assignedRoomNumber}
                    onChange={(e) => setAssignedRoomNumber(e.target.value)}
                    required
                  >
                    {rooms.map((rm) => {
                      const count = residents.filter((r) => r.roomNumber === rm.roomNumber).length;
                      const maxLimit = rm.maxCapacity || 2;
                      const isFull = count >= maxLimit;
                      return (
                        <option key={rm.id} value={rm.roomNumber} disabled={isFull}>
                          Room {rm.roomNumber} ({count}/{maxLimit} Students {isFull ? '• FULL' : `• ${maxLimit - count} spot left`})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="form-actions-row">
                <button type="button" className="btn-secondary" onClick={() => setIsAddResidentModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  <span>{editingResidentId ? 'Save Changes' : 'Assign Student'}</span>
                  <Check size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ATTENDANCE CONFIRMATION MODAL */}
      {confirmMarkModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '440px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: confirmMarkModal.status === 'PRESENT' ? 'var(--color-accent-emerald-light)' : 'var(--color-accent-rose-light)',
                  color: confirmMarkModal.status === 'PRESENT' ? '#10b981' : '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {confirmMarkModal.status === 'PRESENT' ? <CheckCircle2 size={36} /> : <XCircle size={36} />}
              </div>
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.4rem' }}>
              Confirm Attendance Marking
            </h3>

            <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginBottom: '1.4rem' }}>
              Are you sure you want to mark <strong>{confirmMarkModal.resident.studentName}</strong> (Reg No: <code>{confirmMarkModal.resident.regNo}</code>) as{' '}
              <strong style={{ color: confirmMarkModal.status === 'PRESENT' ? '#10b981' : '#ef4444' }}>
                {confirmMarkModal.status}
              </strong> for today ({attDate})?
            </p>

            <div className="form-actions-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmMarkModal(null)}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  handleMarkAttendance(confirmMarkModal.resident, confirmMarkModal.status);
                  setConfirmMarkModal(null);
                }}
                style={{
                  flex: 1.2,
                  background: confirmMarkModal.status === 'PRESENT'
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #ef4444, #dc2626)'
                }}
              >
                <span>Confirm {confirmMarkModal.status}</span>
                <Check size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

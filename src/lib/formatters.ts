import type { Timestamp } from 'firebase/firestore';
import type { AnnouncementCategory, ExamRegistration } from '../types';

export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  try {
    const date = ts.toDate();
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function formatTimestampWithTime(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  try {
    const date = ts.toDate();
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function formatDateString(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function createSlugId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateHallTicketNumber(rollNumber: string, semester: number): string {
  const year = new Date().getFullYear();
  const cleanRoll = rollNumber.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  const suffix = Math.floor(100 + Math.random() * 900);
  return `EEC-${year}-S${semester}-${cleanRoll}-${suffix}`.slice(0, 40);
}

export function getCategoryLabel(category: AnnouncementCategory): string {
  switch (category) {
    case 'urgent':
      return 'Urgent Alert';
    case 'exam':
      return 'Examination';
    case 'academic':
      return 'Academic';
    case 'event':
      return 'Campus Event';
    case 'holiday':
      return 'Holiday Notice';
  }
}

export function getSessionStatusMeta(status: 'upcoming' | 'open' | 'closed'): {
  label: string;
  colorClass: string;
} {
  switch (status) {
    case 'open':
      return { label: 'Registration Open', colorClass: 'text-[#14532D]' };
    case 'upcoming':
      return { label: 'Upcoming', colorClass: 'text-[#92400E]' };
    case 'closed':
      return { label: 'Closed', colorClass: 'text-[#57534E]' };
  }
}

export function getRegistrationStatusMeta(status: 'pending' | 'approved' | 'rejected'): {
  label: string;
  colorClass: string;
} {
  switch (status) {
    case 'approved':
      return { label: 'Approved · Hall Ticket Ready', colorClass: 'text-[#14532D]' };
    case 'pending':
      return { label: 'Pending Review', colorClass: 'text-[#92400E]' };
    case 'rejected':
      return { label: 'Action Required / Rejected', colorClass: 'text-[#991B1B]' };
  }
}

export function exportRegistrationsCsv(registrations: ExamRegistration[]): void {
  const headers = [
    'Hall Ticket',
    'Student Name',
    'Roll Number',
    'Email',
    'Department',
    'Semester',
    'Exam Session',
    'Term',
    'Subjects Count',
    'Fee (INR)',
    'Payment Ref',
    'Status',
    'Admin Remarks',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = registrations.map((r) => [
    r.hallTicketNumber || '—',
    r.studentName,
    r.rollNumber,
    r.studentEmail,
    r.department,
    r.semester,
    r.sessionTitle,
    r.academicTerm,
    r.selectedSubjects.length,
    r.examFee,
    r.paymentReference || '—',
    r.status,
    r.adminRemarks || '',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `einstein-exam-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

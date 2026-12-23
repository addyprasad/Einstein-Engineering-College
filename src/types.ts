import type { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'adityaprasadp233@gmail.com';

export const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Civil Engineering',
  'Information Technology',
] as const;

export type Department = (typeof DEPARTMENTS)[number];
export type DepartmentFilter = 'All Departments' | Department;

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type Semester = (typeof SEMESTERS)[number];
export type SemesterFilter = 'All' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';

export const ANNOUNCEMENT_CATEGORIES = [
  'exam',
  'urgent',
  'academic',
  'event',
  'holiday',
] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export type AnnouncementPriority = 'high' | 'normal';
export type ExamSessionStatus = 'upcoming' | 'open' | 'closed';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ROLL_NUMBER_PATTERN = /^[a-zA-Z0-9_\-/]+$/;

export const FIELD_LIMITS = {
  id: 128,
  email: 160,
  name: 100,
  designation: 100,
  rollNumber: 32,
  batchYear: 12,
  phone: 24,
  title: 140,
  announcementTitle: 160,
  academicTerm: 40,
  dateStr: 20,
  instructions: 1200,
  subject: 120,
  maxSubjects: 12,
  paymentReference: 64,
  hallTicketNumber: 40,
  adminRemarks: 400,
  summary: 280,
  body: 4000,
} as const;

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  designation: string;
  createdAt: Timestamp | null;
}

export interface StudentProfile {
  uid: string;
  email: string;
  fullName: string;
  rollNumber: string;
  department: Department;
  semester: number;
  batchYear: string;
  phone: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExamSession {
  id: string;
  title: string;
  academicTerm: string;
  department: DepartmentFilter;
  semester: number;
  registrationOpenDate: string;
  registrationDeadline: string;
  examStartDate: string;
  examEndDate: string;
  examFee: number;
  status: ExamSessionStatus;
  subjects: string[];
  instructions: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExamRegistration {
  id: string;
  sessionId: string;
  sessionTitle: string;
  academicTerm: string;
  studentUid: string;
  studentEmail: string;
  studentName: string;
  rollNumber: string;
  department: Department;
  semester: number;
  selectedSubjects: string[];
  examFee: number;
  paymentReference: string;
  hallTicketNumber: string;
  status: RegistrationStatus;
  adminRemarks: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  department: DepartmentFilter;
  semester: SemesterFilter;
  summary: string;
  body: string;
  publishedBy: string;
  publishedByName: string;
  pinned: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type AppView = 'home' | 'student' | 'admin' | 'notices' | 'exams';
export type LoginIntent = 'student' | 'admin';

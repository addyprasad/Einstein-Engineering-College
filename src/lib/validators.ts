import {
  DEPARTMENTS,
  FIELD_LIMITS,
  ID_PATTERN,
  ROLL_NUMBER_PATTERN,
  type AnnouncementCategory,
  type AnnouncementPriority,
  type Department,
  type DepartmentFilter,
  type ExamSessionStatus,
  type SemesterFilter,
} from '../types';

export function cleanText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidFirestoreId(value: string): boolean {
  return value.length >= 1 && value.length <= FIELD_LIMITS.id && ID_PATTERN.test(value);
}

export function validateStudentInput(input: {
  fullName: string;
  rollNumber: string;
  department: Department;
  semester: number;
  batchYear: string;
  phone: string;
}): string | null {
  const name = cleanText(input.fullName, FIELD_LIMITS.name);
  const roll = cleanText(input.rollNumber, FIELD_LIMITS.rollNumber);
  const batch = cleanText(input.batchYear, FIELD_LIMITS.batchYear);
  const phone = cleanText(input.phone, FIELD_LIMITS.phone);

  if (name.length < 2) return 'Full name must be at least 2 characters.';
  if (roll.length < 4 || !ROLL_NUMBER_PATTERN.test(roll)) {
    return 'Roll number must be 4–32 characters using letters, numbers, hyphens, or slashes.';
  }
  if (!DEPARTMENTS.includes(input.department)) return 'Please select a valid department.';
  if (!Number.isInteger(input.semester) || input.semester < 1 || input.semester > 8) {
    return 'Semester must be between 1 and 8.';
  }
  if (batch.length < 4) return 'Please enter a valid batch year (e.g., 2024–2028).';
  if (phone.length > FIELD_LIMITS.phone) return 'Phone number is too long.';
  return null;
}

export function validateExamSessionInput(input: {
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
}): string | null {
  if (cleanText(input.title, FIELD_LIMITS.title).length < 3) {
    return 'Exam title must be at least 3 characters.';
  }
  if (cleanText(input.academicTerm, FIELD_LIMITS.academicTerm).length < 3) {
    return 'Academic term is required (e.g., Autumn 2026).';
  }
  if (!Number.isInteger(input.semester) || input.semester < 1 || input.semester > 8) {
    return 'Semester must be between 1 and 8.';
  }
  if (
    !input.registrationOpenDate ||
    !input.registrationDeadline ||
    !input.examStartDate ||
    !input.examEndDate
  ) {
    return 'All registration and examination dates are required.';
  }
  if (Number.isNaN(input.examFee) || input.examFee < 0 || input.examFee > 100000) {
    return 'Exam fee must be between 0 and 100,000.';
  }
  if (input.subjects.length < 1 || input.subjects.length > FIELD_LIMITS.maxSubjects) {
    return 'Provide between 1 and 12 subjects.';
  }
  if (input.subjects.some((s) => cleanText(s, FIELD_LIMITS.subject).length < 2)) {
    return 'Each subject line must be at least 2 characters.';
  }
  if (cleanText(input.instructions, FIELD_LIMITS.instructions).length > FIELD_LIMITS.instructions) {
    return 'Instructions exceed maximum allowed length.';
  }
  return null;
}

export function validateAnnouncementInput(input: {
  title: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  department: DepartmentFilter;
  semester: SemesterFilter;
  summary: string;
  body: string;
}): string | null {
  if (cleanText(input.title, FIELD_LIMITS.announcementTitle).length < 3) {
    return 'Notice title must be at least 3 characters.';
  }
  if (cleanText(input.summary, FIELD_LIMITS.summary).length < 5) {
    return 'Summary must be at least 5 characters.';
  }
  if (cleanText(input.body, FIELD_LIMITS.body).length < 5) {
    return 'Full notice text must be at least 5 characters.';
  }
  return null;
}

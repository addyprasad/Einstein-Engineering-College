import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Database,
  Download,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { usePortal } from './PortalContext';
import {
  ANNOUNCEMENT_CATEGORIES,
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEPARTMENTS,
  FIELD_LIMITS,
  SEMESTERS,
  type AdminRecord,
  type Announcement,
  type AnnouncementCategory,
  type AnnouncementPriority,
  type DepartmentFilter,
  type ExamRegistration,
  type ExamSession,
  type ExamSessionStatus,
  type RegistrationStatus,
  type SemesterFilter,
  type StudentProfile,
} from '../types';
import {
  cleanText,
  validateAnnouncementInput,
  validateExamSessionInput,
} from '../lib/validators';
import {
  createSlugId,
  exportRegistrationsCsv,
  formatCurrency,
  formatDateString,
  formatTimestamp,
  generateHallTicketNumber,
  getCategoryLabel,
  getSessionStatusMeta,
} from '../lib/formatters';
import { seedCollegeSampleData } from '../lib/seedData';

type AdminTab = 'registrations' | 'sessions' | 'announcements' | 'students';

export function AdminConsoleView({
  onOpenHallTicket,
}: {
  onOpenHallTicket: (reg: ExamRegistration) => void;
}) {
  const {
    user,
    isAdmin,
    adminRecord,
    examSessions,
    announcements,
    openLoginModal,
    showToast,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<AdminTab>('registrations');
  const [seeding, setSeeding] = useState(false);

  // Admin-only collections
  const [registrations, setRegistrations] = useState<ExamRegistration[]>([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(true);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);

  // Registration filters & review modal
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | RegistrationStatus>('all');
  const [regSearch, setRegSearch] = useState('');
  const [reviewingReg, setReviewingReg] = useState<ExamRegistration | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Exam Session form state
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [academicTerm, setAcademicTerm] = useState('Winter 2026');
  const [sessionDept, setSessionDept] = useState<DepartmentFilter>('All Departments');
  const [sessionSem, setSessionSem] = useState<number>(5);
  const [regOpenDate, setRegOpenDate] = useState('2026-12-20');
  const [regDeadline, setRegDeadline] = useState('2027-01-15');
  const [examStartDate, setExamStartDate] = useState('2027-01-28');
  const [examEndDate, setExamEndDate] = useState('2027-02-12');
  const [examFee, setExamFee] = useState('1800');
  const [sessionStatus, setSessionStatus] = useState<ExamSessionStatus>('open');
  const [subjectsText, setSubjectsText] = useState(
    'CS501 · Algorithms\nCS502 · Database Systems\nCS503 · Operating Systems'
  );
  const [sessionInstructions, setSessionInstructions] = useState('');
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);

  // Announcement form state
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<AnnouncementCategory>('exam');
  const [noticePriority, setNoticePriority] = useState<AnnouncementPriority>('high');
  const [noticeDept, setNoticeDept] = useState<DepartmentFilter>('All Departments');
  const [noticeSem, setNoticeSem] = useState<SemesterFilter>('All');
  const [noticeSummary, setNoticeSummary] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [noticeBusy, setNoticeBusy] = useState(false);

  // Student search & add admin
  const [studentSearch, setStudentSearch] = useState('');
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('Examination Officer');

  // Admin-scoped live listeners
  useEffect(() => {
    if (!user || !isAdmin) return;

    const regQuery = query(collection(db, 'registrations'), limit(100));
    const unsubRegs = onSnapshot(
      regQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as ExamRegistration),
          id: d.id,
        }));
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setRegistrations(list);
        setRegistrationsLoading(false);
      },
      (error) => {
        setRegistrationsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'registrations');
      }
    );

    const stuQuery = query(collection(db, 'students'), limit(100));
    const unsubStudents = onSnapshot(
      stuQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as StudentProfile);
        list.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
        setStudents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'students')
    );

    const admQuery = query(collection(db, 'admins'), limit(50));
    const unsubAdmins = onSnapshot(
      admQuery,
      (snap) => {
        setAdminsList(snap.docs.map((d) => d.data() as AdminRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'admins')
    );

    return () => {
      unsubRegs();
      unsubStudents();
      unsubAdmins();
    };
  }, [user, isAdmin]);

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      if (regStatusFilter !== 'all' && r.status !== regStatusFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q) ||
        r.sessionTitle.toLowerCase().includes(q) ||
        r.studentEmail.toLowerCase().includes(q)
      );
    });
  }, [registrations, regStatusFilter, regSearch]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const pendingCount = registrations.filter((r) => r.status === 'pending').length;
  const openSessionsCount = examSessions.filter((s) => s.status === 'open').length;

  if (!user || !isAdmin) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917] mb-3">
          College Admin Console
        </h1>
        <p className="text-sm text-[#57534E] mb-8">
          Administrator sign-in is required to create exam windows, approve student exam
          registrations, issue hall tickets, and broadcast official alerts.
        </p>
        <button
          type="button"
          onClick={() => openLoginModal('admin')}
          className="px-6 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
        >
          College Admin Login
        </button>
      </main>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const result = await seedCollegeSampleData(
        user.uid,
        adminRecord?.name ?? user.displayName ?? 'Controller of Examinations'
      );
      showToast(
        `Loaded ${result.sessionsAdded} exam sessions and ${result.announcementsAdded} announcements.`,
        'success'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleApproveRegistration = async (reg: ExamRegistration, remarks = '') => {
    setReviewBusy(true);
    const hallTicket =
      reg.hallTicketNumber || generateHallTicketNumber(reg.rollNumber, reg.semester);
    try {
      await updateDoc(doc(db, 'registrations', reg.id), {
        status: 'approved',
        hallTicketNumber: hallTicket,
        adminRemarks: cleanText(remarks || 'Approved by Examinations Office.', FIELD_LIMITS.adminRemarks),
        updatedAt: serverTimestamp(),
      });
      setReviewingReg(null);
      setReviewRemarks('');
      showToast(`Approved ${reg.rollNumber} · Hall Ticket ${hallTicket}`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${reg.id}`);
    } finally {
      setReviewBusy(false);
    }
  };

  const handleRejectRegistration = async (reg: ExamRegistration, remarks: string) => {
    setReviewBusy(true);
    try {
      await updateDoc(doc(db, 'registrations', reg.id), {
        status: 'rejected',
        hallTicketNumber: '',
        adminRemarks: cleanText(
          remarks || 'Verification incomplete. Please review fee reference or subject list.',
          FIELD_LIMITS.adminRemarks
        ),
        updatedAt: serverTimestamp(),
      });
      setReviewingReg(null);
      setReviewRemarks('');
      showToast(`Marked registration for ${reg.rollNumber} as rejected.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${reg.id}`);
    } finally {
      setReviewBusy(false);
    }
  };

  const resetSessionForm = () => {
    setEditingSessionId(null);
    setSessionTitle('');
    setAcademicTerm('Winter 2026');
    setSessionDept('All Departments');
    setSessionSem(5);
    setRegOpenDate('2026-12-20');
    setRegDeadline('2027-01-15');
    setExamStartDate('2027-01-28');
    setExamEndDate('2027-02-12');
    setExamFee('1800');
    setSessionStatus('open');
    setSubjectsText('CS501 · Algorithms\nCS502 · Database Systems\nCS503 · Operating Systems');
    setSessionInstructions('');
    setSessionError(null);
  };

  const loadSessionForEdit = (s: ExamSession) => {
    setEditingSessionId(s.id);
    setSessionTitle(s.title);
    setAcademicTerm(s.academicTerm);
    setSessionDept(s.department);
    setSessionSem(s.semester);
    setRegOpenDate(s.registrationOpenDate);
    setRegDeadline(s.registrationDeadline);
    setExamStartDate(s.examStartDate);
    setExamEndDate(s.examEndDate);
    setExamFee(String(s.examFee));
    setSessionStatus(s.status);
    setSubjectsText(s.subjects.join('\n'));
    setSessionInstructions(s.instructions);
    setSessionError(null);
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = subjectsText
      .split('\n')
      .map((line) => cleanText(line, FIELD_LIMITS.subject))
      .filter(Boolean);
    const feeNum = Number(examFee);

    const validationError = validateExamSessionInput({
      title: sessionTitle,
      academicTerm,
      department: sessionDept,
      semester: sessionSem,
      registrationOpenDate: regOpenDate,
      registrationDeadline: regDeadline,
      examStartDate,
      examEndDate,
      examFee: feeNum,
      status: sessionStatus,
      subjects,
      instructions: sessionInstructions,
    });
    if (validationError) {
      setSessionError(validationError);
      return;
    }

    setSessionError(null);
    setSessionBusy(true);
    const id = editingSessionId ?? createSlugId('exam');

    try {
      const payload = {
        title: cleanText(sessionTitle, FIELD_LIMITS.title),
        academicTerm: cleanText(academicTerm, FIELD_LIMITS.academicTerm),
        department: sessionDept,
        semester: Number(sessionSem),
        registrationOpenDate: regOpenDate,
        registrationDeadline: regDeadline,
        examStartDate,
        examEndDate,
        examFee: feeNum,
        status: sessionStatus,
        subjects,
        instructions: cleanText(sessionInstructions, FIELD_LIMITS.instructions),
        updatedAt: serverTimestamp(),
      };

      if (editingSessionId) {
        await updateDoc(doc(db, 'examSessions', id), payload);
        showToast('Exam session updated.', 'success');
      } else {
        await setDoc(doc(db, 'examSessions', id), {
          id,
          ...payload,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
        showToast('New semester exam session published.', 'success');
      }
      resetSessionForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `examSessions/${id}`);
    } finally {
      setSessionBusy(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'examSessions', id));
      showToast('Exam session removed.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `examSessions/${id}`);
    }
  };

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeCategory('exam');
    setNoticePriority('high');
    setNoticeDept('All Departments');
    setNoticeSem('All');
    setNoticeSummary('');
    setNoticeBody('');
    setNoticePinned(false);
    setNoticeError(null);
  };

  const loadNoticeForEdit = (n: Announcement) => {
    setEditingNoticeId(n.id);
    setNoticeTitle(n.title);
    setNoticeCategory(n.category);
    setNoticePriority(n.priority);
    setNoticeDept(n.department);
    setNoticeSem(n.semester);
    setNoticeSummary(n.summary);
    setNoticeBody(n.body);
    setNoticePinned(n.pinned);
    setNoticeError(null);
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateAnnouncementInput({
      title: noticeTitle,
      category: noticeCategory,
      priority: noticePriority,
      department: noticeDept,
      semester: noticeSem,
      summary: noticeSummary,
      body: noticeBody,
    });
    if (validationError) {
      setNoticeError(validationError);
      return;
    }

    setNoticeError(null);
    setNoticeBusy(true);
    const id = editingNoticeId ?? createSlugId('notice');

    try {
      const payload = {
        title: cleanText(noticeTitle, FIELD_LIMITS.announcementTitle),
        category: noticeCategory,
        priority: noticePriority,
        department: noticeDept,
        semester: noticeSem,
        summary: cleanText(noticeSummary, FIELD_LIMITS.summary),
        body: cleanText(noticeBody, FIELD_LIMITS.body),
        pinned: noticePinned,
        updatedAt: serverTimestamp(),
      };

      if (editingNoticeId) {
        await updateDoc(doc(db, 'announcements', id), payload);
        showToast('Announcement updated.', 'success');
      } else {
        await setDoc(doc(db, 'announcements', id), {
          id,
          ...payload,
          publishedBy: user.uid,
          publishedByName:
            adminRecord?.name ?? user.displayName ?? 'Controller of Examinations',
          createdAt: serverTimestamp(),
        });
        showToast('Official notice published to all students.', 'success');
      }
      resetNoticeForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `announcements/${id}`);
    } finally {
      setNoticeBusy(false);
    }
  };

  const handleTogglePin = async (n: Announcement) => {
    try {
      await updateDoc(doc(db, 'announcements', n.id), {
        pinned: !n.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `announcements/${n.id}`);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'announcements', id));
      showToast('Announcement deleted.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = newAdminUid.trim();
    if (!uid || !newAdminEmail.trim() || !newAdminName.trim()) return;
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: cleanText(newAdminEmail, FIELD_LIMITS.email),
        name: cleanText(newAdminName, FIELD_LIMITS.name),
        designation: cleanText(newAdminRole, FIELD_LIMITS.designation),
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('Authorized administrator added.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-[#1C1917] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#78716C] mb-1">
            Administration · {user.email}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            College Admin Console
          </h1>
          <p className="text-sm text-[#57534E] mt-1.5">
            Manage semester examination windows, student hall tickets, and official college notices.
          </p>
        </div>
        {examSessions.length === 0 && announcements.length === 0 && (
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Loading Sample Data...' : 'Load Sample College Data'}
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E0D8] bg-white mb-8">
        <div className="p-5 border-b lg:border-b-0 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Total Registrations</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
            {registrations.length}
          </p>
        </div>
        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Pending Reviews</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#92400E] tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="p-5 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Open Exam Windows</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#14532D] tabular-nums">
            {openSessionsCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#78716C] mb-1">Published Notices</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1E3A8A] tabular-nums">
            {announcements.length}
          </p>
        </div>
      </section>

      {/* Admin Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EEE6] mb-8 w-fit">
        {(
          [
            { id: 'registrations', label: `Registrations (${pendingCount} pending)` },
            { id: 'sessions', label: `Exam Sessions (${examSessions.length})` },
            { id: 'announcements', label: `Notices (${announcements.length})` },
            { id: 'students', label: `Directory (${students.length})` },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#1E3A8A] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Registrations Review Queue */}
      {activeTab === 'registrations' && (
        <section>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EEE6]">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRegStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                    regStatusFilter === st
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search roll no or name..."
                  className="h-9 pl-9 pr-3 text-sm bg-white border border-[#D6D0C6]"
                />
              </div>
              <button
                type="button"
                disabled={filteredRegistrations.length === 0}
                onClick={() => exportRegistrationsCsv(filteredRegistrations)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E0D8] overflow-x-auto">
            {registrationsLoading ? (
              <div className="p-8 text-sm text-[#57534E]">Loading student registrations...</div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#57534E]">
                No exam registrations match the current filter.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E0D8] bg-[#FBF9F5] text-xs text-[#78716C]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Student</th>
                    <th className="py-3 px-4 font-medium">Examination</th>
                    <th className="py-3 px-4 font-medium">Fee Ref</th>
                    <th className="py-3 px-4 font-medium">Hall Ticket</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBE6DF]">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#FBF9F5]">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#1C1917]">{reg.studentName}</div>
                        <div className="text-xs font-mono text-[#78716C] tabular-nums">
                          {reg.rollNumber} · {reg.department} (S{reg.semester})
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#1C1917]">{reg.sessionTitle}</div>
                        <div className="text-xs text-[#78716C] font-mono tabular-nums">
                          {reg.selectedSubjects.length} subjects · {formatCurrency(reg.examFee)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#44403C]">
                        {reg.paymentReference || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#1E3A8A] tabular-nums">
                        {reg.hallTicketNumber || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-medium capitalize ${
                            reg.status === 'approved'
                              ? 'text-[#14532D]'
                              : reg.status === 'rejected'
                                ? 'text-[#991B1B]'
                                : 'text-[#92400E]'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {reg.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void handleApproveRegistration(reg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingReg(reg);
                              setReviewRemarks(reg.adminRemarks);
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-[#F5F2EC] cursor-pointer whitespace-nowrap"
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenHallTicket(reg)}
                            className="px-2.5 py-1.5 text-xs font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-[#F5F2EC] cursor-pointer whitespace-nowrap"
                          >
                            Ticket
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: Exam Sessions Manager */}
      {activeTab === 'sessions' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={(e) => void handleSaveSession(e)}
            className="lg:col-span-5 bg-white border border-[#E5E0D8] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                {editingSessionId ? 'Edit Exam Session' : 'Create Exam Session'}
              </h2>
              {editingSessionId && (
                <button
                  type="button"
                  onClick={resetSessionForm}
                  className="text-xs text-[#57534E] underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">Title</label>
              <input
                type="text"
                required
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="B.Tech Semester V End-Term Exams"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Term</label>
                <input
                  type="text"
                  required
                  value={academicTerm}
                  onChange={(e) => setAcademicTerm(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Status</label>
                <select
                  value={sessionStatus}
                  onChange={(e) => setSessionStatus(e.target.value as ExamSessionStatus)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  <option value="open">Open</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Department</label>
                <select
                  value={sessionDept}
                  onChange={(e) => setSessionDept(e.target.value as DepartmentFilter)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  <option value="All Departments">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Semester</label>
                <select
                  value={sessionSem}
                  onChange={(e) => setSessionSem(Number(e.target.value))}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Reg Opens</label>
                <input
                  type="date"
                  required
                  value={regOpenDate}
                  onChange={(e) => setRegOpenDate(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Reg Deadline
                </label>
                <input
                  type="date"
                  required
                  value={regDeadline}
                  onChange={(e) => setRegDeadline(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Exam Start</label>
                <input
                  type="date"
                  required
                  value={examStartDate}
                  onChange={(e) => setExamStartDate(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Exam End</label>
                <input
                  type="date"
                  required
                  value={examEndDate}
                  onChange={(e) => setExamEndDate(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">
                Examination Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                required
                value={examFee}
                onChange={(e) => setExamFee(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono bg-white border border-[#D6D0C6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">
                Subjects (one per line, max 12)
              </label>
              <textarea
                rows={4}
                required
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                className="w-full p-3 text-xs font-mono bg-white border border-[#D6D0C6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">
                Candidate Instructions
              </label>
              <textarea
                rows={2}
                value={sessionInstructions}
                onChange={(e) => setSessionInstructions(e.target.value)}
                className="w-full p-3 text-sm bg-white border border-[#D6D0C6]"
                placeholder="Hall ticket and reporting instructions..."
              />
            </div>

            {sessionError && (
              <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/60 border border-[#FECACA] p-2.5">
                {sessionError}
              </p>
            )}

            <button
              type="submit"
              disabled={sessionBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {sessionBusy
                ? 'Saving...'
                : editingSessionId
                  ? 'Save Session Changes'
                  : 'Publish Exam Session'}
            </button>
          </form>

          <div className="lg:col-span-7 border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
            {examSessions.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#57534E]">
                No exam sessions created yet. Use the form on the left to publish one.
              </div>
            ) : (
              examSessions.map((s) => {
                const meta = getSessionStatusMeta(s.status);
                return (
                  <div key={s.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1">
                        <span className={`font-medium ${meta.colorClass}`}>{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{s.academicTerm}</span>
                        <span aria-hidden="true">·</span>
                        <span>{s.department}</span>
                        <span aria-hidden="true">·</span>
                        <span>Sem {s.semester}</span>
                      </div>
                      <h3 className="font-serif text-lg font-medium text-[#1C1917]">{s.title}</h3>
                      <p className="text-xs font-mono text-[#57534E] tabular-nums mt-1">
                        Deadline {formatDateString(s.registrationDeadline)} ·{' '}
                        {formatCurrency(s.examFee)} · {s.subjects.length} subjects
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadSessionForEdit(s)}
                        className="px-3 py-1.5 text-xs font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSession(s.id)}
                        aria-label={`Delete ${s.title}`}
                        className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]/60 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* TAB 3: Announcements & Alerts Manager */}
      {activeTab === 'announcements' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={(e) => void handleSaveNotice(e)}
            className="lg:col-span-5 bg-white border border-[#E5E0D8] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                {editingNoticeId ? 'Edit Notice' : 'Broadcast Notice / Alert'}
              </h2>
              {editingNoticeId && (
                <button
                  type="button"
                  onClick={resetNoticeForm}
                  className="text-xs text-[#57534E] underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">Headline</label>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="e.g. Exam Registration Deadline Extended"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Category</label>
                <select
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value as AnnouncementCategory)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  {ANNOUNCEMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {getCategoryLabel(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Priority</label>
                <select
                  value={noticePriority}
                  onChange={(e) => setNoticePriority(e.target.value as AnnouncementPriority)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  <option value="high">High (Urgent Alert)</option>
                  <option value="normal">Normal</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Target Department
                </label>
                <select
                  value={noticeDept}
                  onChange={(e) => setNoticeDept(e.target.value as DepartmentFilter)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  <option value="All Departments">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Target Semester
                </label>
                <select
                  value={noticeSem}
                  onChange={(e) => setNoticeSem(e.target.value as SemesterFilter)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-[#D6D0C6]"
                >
                  <option value="All">All Semesters</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={String(s)}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">
                Short Summary
              </label>
              <input
                type="text"
                required
                value={noticeSummary}
                onChange={(e) => setNoticeSummary(e.target.value)}
                maxLength={FIELD_LIMITS.summary}
                placeholder="One-line takeaway displayed in alert feeds"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-1">
                Full Circular Text
              </label>
              <textarea
                rows={4}
                required
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                maxLength={FIELD_LIMITS.body}
                className="w-full p-3 text-sm bg-white border border-[#D6D0C6]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="accent-[#1E3A8A] w-4 h-4"
              />
              Pin this notice to the top of the college notice board
            </label>

            {noticeError && (
              <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/60 border border-[#FECACA] p-2.5">
                {noticeError}
              </p>
            )}

            <button
              type="submit"
              disabled={noticeBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {noticeBusy
                ? 'Publishing...'
                : editingNoticeId
                  ? 'Save Notice Changes'
                  : 'Publish Official Notice'}
            </button>
          </form>

          <div className="lg:col-span-7 border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
            {announcements.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#57534E]">
                No announcements published yet.
              </div>
            ) : (
              announcements.map((n) => (
                <div key={n.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1">
                      <span
                        className={
                          n.priority === 'high'
                            ? 'font-semibold text-[#991B1B]'
                            : 'font-medium text-[#1E3A8A]'
                        }
                      >
                        {getCategoryLabel(n.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{n.department}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimestamp(n.createdAt)}
                      </span>
                      {n.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1C1917]">Pinned</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917]">{n.title}</h3>
                    <p className="text-sm text-[#57534E] mt-1">{n.summary}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleTogglePin(n)}
                      title={n.pinned ? 'Unpin notice' : 'Pin notice'}
                      className={`p-1.5 cursor-pointer ${
                        n.pinned ? 'text-[#1E3A8A]' : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => loadNoticeForEdit(n)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNotice(n.id)}
                      aria-label={`Delete ${n.title}`}
                      className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]/60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 4: Student Directory & Admin Accounts */}
      {activeTab === 'students' && (
        <section className="space-y-10">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Registered Students ({students.length})
              </h2>
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search students..."
                  className="h-9 pl-9 pr-3 text-sm bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            <div className="bg-white border border-[#E5E0D8] overflow-x-auto">
              {filteredStudents.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#57534E]">
                  No student profiles have been created yet.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E0D8] bg-[#FBF9F5] text-xs text-[#78716C]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Roll Number</th>
                      <th className="py-3 px-4 font-medium">Name</th>
                      <th className="py-3 px-4 font-medium">Department</th>
                      <th className="py-3 px-4 font-medium">Semester</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBE6DF]">
                    {filteredStudents.map((s) => (
                      <tr key={s.uid} className="hover:bg-[#FBF9F5]">
                        <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums">
                          {s.rollNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#1C1917]">{s.fullName}</td>
                        <td className="py-3 px-4 text-[#44403C]">{s.department}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#44403C]">
                          {s.semester}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#57534E]">{s.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="border-t border-[#E5E0D8] pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] mb-3">
                Authorized College Administrators
              </h3>
              <div className="border-t border-[#E5E0D8] divide-y divide-[#E5E0D8] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[#1C1917]">Primary Portal Administrator</p>
                    <p className="text-xs font-mono text-[#78716C]">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                  </div>
                  <span className="text-xs text-[#14532D] font-medium">Verified owner</span>
                </div>
                {adminsList.map((a) => (
                  <div key={a.uid} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-[#1C1917]">
                        {a.name} · <span className="font-normal text-[#57534E]">{a.designation}</span>
                      </p>
                      <p className="text-xs font-mono text-[#78716C]">{a.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => void handleAddAdmin(e)}
              className="lg:col-span-5 bg-white border border-[#E5E0D8] p-5 space-y-3"
            >
              <h4 className="font-serif text-lg font-medium text-[#1C1917]">
                Authorize Additional Admin
              </h4>
              <input
                type="text"
                required
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase User UID"
                className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#D6D0C6]"
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Admin Google Email"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
              <input
                type="text"
                required
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Full Name"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
              <input
                type="text"
                required
                value={newAdminRole}
                onChange={(e) => setNewAdminRole(e.target.value)}
                placeholder="Designation"
                className="w-full h-9 px-3 text-sm bg-white border border-[#D6D0C6]"
              />
              <button
                type="submit"
                className="w-full py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
              >
                Grant Admin Access
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Registration Review Modal */}
      {reviewingReg && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E5E0D8] w-full max-w-lg p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={() => setReviewingReg(null)}
              aria-label="Close review modal"
              className="absolute top-5 right-5 p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs font-mono text-[#78716C] tabular-nums mb-1">
              {reviewingReg.rollNumber} · {reviewingReg.department}
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917] mb-1">
              {reviewingReg.studentName}
            </h3>
            <p className="text-sm text-[#57534E] mb-4">{reviewingReg.sessionTitle}</p>

            <div className="border-y border-[#EBE6DF] py-3 mb-4 text-xs space-y-1.5">
              <p>
                <span className="text-[#78716C]">Payment Ref:</span>{' '}
                <span className="font-mono text-[#1C1917]">
                  {reviewingReg.paymentReference || 'Not supplied'}
                </span>
              </p>
              <p>
                <span className="text-[#78716C]">Subjects:</span>{' '}
                <span className="text-[#1C1917]">
                  {reviewingReg.selectedSubjects.join(', ')}
                </span>
              </p>
            </div>

            <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
              Office Remarks
            </label>
            <textarea
              rows={3}
              value={reviewRemarks}
              onChange={(e) => setReviewRemarks(e.target.value)}
              maxLength={FIELD_LIMITS.adminRemarks}
              placeholder="Optional verification note or reason for rejection..."
              className="w-full p-3 text-sm bg-white border border-[#D6D0C6] mb-5"
            />

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={reviewBusy}
                onClick={() => void handleRejectRegistration(reviewingReg, reviewRemarks)}
                className="px-4 py-2 text-xs font-medium border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]/50 cursor-pointer"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={reviewBusy}
                onClick={() => void handleApproveRegistration(reviewingReg, reviewRemarks)}
                className="px-5 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
              >
                {reviewingReg.status === 'approved'
                  ? 'Update Remarks'
                  : 'Approve & Issue Hall Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

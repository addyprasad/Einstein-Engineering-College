import { useEffect, useMemo, useState } from 'react';
import { deleteDoc, doc } from 'firebase/firestore';
import { Check, FileText, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { usePortal } from './PortalContext';
import {
  DEPARTMENTS,
  SEMESTERS,
  type Announcement,
  type Department,
  type ExamRegistration,
  type ExamSession,
} from '../types';
import { validateStudentInput } from '../lib/validators';
import {
  formatCurrency,
  formatDateString,
  formatTimestamp,
  getCategoryLabel,
  getRegistrationStatusMeta,
} from '../lib/formatters';

type StudentTab = 'exams' | 'registrations' | 'alerts' | 'profile';

export function StudentPortalView({
  onSelectNotice,
  onRegisterExam,
  onOpenHallTicket,
}: {
  onSelectNotice: (notice: Announcement) => void;
  onRegisterExam: (session: ExamSession) => void;
  onOpenHallTicket: (reg: ExamRegistration) => void;
}) {
  const {
    user,
    studentProfile,
    studentProfileLoading,
    saveStudentProfile,
    examSessions,
    myRegistrations,
    myRegistrationsLoading,
    announcements,
    readAlertIds,
    markAlertRead,
    openLoginModal,
    showToast,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<StudentTab>('exams');
  const [showAllSessions, setShowAllSessions] = useState(false);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState<Department>('Computer Science');
  const [semester, setSemester] = useState(5);
  const [batchYear, setBatchYear] = useState('2024–2028');
  const [phone, setPhone] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (studentProfile) {
      setFullName(studentProfile.fullName);
      setRollNumber(studentProfile.rollNumber);
      setDepartment(studentProfile.department);
      setSemester(studentProfile.semester);
      setBatchYear(studentProfile.batchYear);
      setPhone(studentProfile.phone);
    } else if (user) {
      setFullName(user.displayName ?? '');
    }
  }, [studentProfile, user]);

  const relevantAlerts = useMemo(() => {
    if (!studentProfile) return announcements;
    return announcements.filter(
      (a) =>
        (a.department === 'All Departments' || a.department === studentProfile.department) &&
        (a.semester === 'All' || a.semester === String(studentProfile.semester))
    );
  }, [announcements, studentProfile]);

  const unreadAlerts = relevantAlerts.filter((a) => !readAlertIds.has(a.id));
  const urgentUnread = unreadAlerts.filter((a) => a.priority === 'high');
  const approvedCount = myRegistrations.filter((r) => r.status === 'approved').length;

  const matchedOpenSessions = useMemo(() => {
    const open = examSessions.filter((s) => s.status === 'open');
    if (showAllSessions || !studentProfile) return open;
    return open.filter(
      (s) =>
        s.department === 'All Departments' || s.department === studentProfile.department
    );
  }, [examSessions, showAllSessions, studentProfile]);

  const regBySession = useMemo(() => {
    const map = new Map<string, ExamRegistration>();
    for (const r of myRegistrations) map.set(r.sessionId, r);
    return map;
  }, [myRegistrations]);

  if (!user) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917] mb-3">
          Student Portal
        </h1>
        <p className="text-sm text-[#57534E] mb-8">
          Sign in with your Google account to register for semester examinations, download hall
          tickets, and view personalized college notifications.
        </p>
        <button
          type="button"
          onClick={() => openLoginModal('student')}
          className="px-6 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
        >
          Student Login
        </button>
      </main>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateStudentInput({
      fullName,
      rollNumber,
      department,
      semester,
      batchYear,
      phone,
    });
    if (validationError) {
      setProfileError(validationError);
      return;
    }
    setProfileError(null);
    setProfileSaving(true);
    try {
      await saveStudentProfile({
        fullName,
        rollNumber,
        department,
        semester,
        batchYear,
        phone,
      });
      if (!studentProfile) setActiveTab('exams');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleWithdraw = async (reg: ExamRegistration) => {
    if (reg.status !== 'pending') return;
    try {
      await deleteDoc(doc(db, 'registrations', reg.id));
      showToast('Pending registration withdrawn.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `registrations/${reg.id}`);
    }
  };

  // First-time onboarding gate when student has not yet saved roll number & branch
  if (!studentProfileLoading && !studentProfile) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E5E0D8] p-6 sm:p-10">
          <p className="text-xs text-[#78716C] mb-1">Student Onboarding · {user.email}</p>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917] mb-2">
            Complete Your Academic Profile
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6">
            Enter your Einstein Engineering College enrollment details once so we can match you to
            eligible semester exams and department alerts.
          </p>

          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  College Roll Number
                </label>
                <input
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. EEC24CS042"
                  className="w-full h-10 px-3 text-sm font-mono uppercase bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Current Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Batch Year</label>
                <input
                  type="text"
                  required
                  value={batchYear}
                  onChange={(e) => setBatchYear(e.target.value)}
                  placeholder="2024–2028"
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            {profileError && (
              <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/60 border border-[#FECACA] p-3">
                {profileError}
              </p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="px-6 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
              >
                {profileSaving ? 'Saving Profile...' : 'Save & Enter Student Portal'}
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-[#1C1917] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#78716C] mb-1 font-mono tabular-nums">
            {studentProfile?.rollNumber ?? '—'} · {studentProfile?.department} · Semester{' '}
            {studentProfile?.semester}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Welcome, {studentProfile?.fullName ?? user.displayName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
        >
          Edit academic profile
        </button>
      </div>

      {/* Hairline KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E0D8] bg-white mb-8">
        <div className="p-5 border-b lg:border-b-0 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Registered Exams</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
            {myRegistrations.length}
          </p>
        </div>
        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Approved Hall Tickets</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#14532D] tabular-nums">
            {approvedCount}
          </p>
        </div>
        <div className="p-5 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Unread Notices</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1E3A8A] tabular-nums">
            {unreadAlerts.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#78716C] mb-1">Urgent Unread</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#991B1B] tabular-nums">
            {urgentUnread.length}
          </p>
        </div>
      </section>

      {/* Segmented Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EEE6] mb-8 w-fit">
        {(
          [
            { id: 'exams', label: 'Open Exams' },
            { id: 'registrations', label: `My Registrations (${myRegistrations.length})` },
            { id: 'alerts', label: `Alerts (${unreadAlerts.length})` },
            { id: 'profile', label: 'Academic Profile' },
          ] as { id: StudentTab; label: string }[]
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

      {/* Tab: Open Semester Exams */}
      {activeTab === 'exams' && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Eligible Open Examinations
            </h2>
            <button
              type="button"
              onClick={() => setShowAllSessions((v) => !v)}
              className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
            >
              {showAllSessions ? 'Show my department only' : 'Show all departments'}
            </button>
          </div>

          {matchedOpenSessions.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-white p-10 text-center text-sm text-[#57534E]">
              No open examination windows currently match {studentProfile?.department}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matchedOpenSessions.map((session) => {
                const existing = regBySession.get(session.id);
                return (
                  <div
                    key={session.id}
                    className="bg-white border border-[#E5E0D8] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#78716C] mb-1.5">
                        <span className="font-medium text-[#14532D]">Open</span>
                        <span aria-hidden="true">·</span>
                        <span>{session.academicTerm}</span>
                        <span aria-hidden="true">·</span>
                        <span>Sem {session.semester}</span>
                      </div>
                      <h3 className="font-serif text-xl font-medium text-[#1C1917] mb-1">
                        {session.title}
                      </h3>
                      <p className="text-xs text-[#57534E] font-mono tabular-nums mb-4">
                        {session.department} · {session.subjects.length} subjects ·{' '}
                        {formatCurrency(session.examFee)}
                      </p>
                      <p className="text-xs text-[#78716C] font-mono tabular-nums mb-5">
                        Deadline: {formatDateString(session.registrationDeadline)} · Exams start{' '}
                        {formatDateString(session.examStartDate)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#EBE6DF]">
                      <span className="text-xs text-[#57534E]">
                        {existing
                          ? getRegistrationStatusMeta(existing.status).label
                          : 'Not yet submitted'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRegisterExam(session)}
                        className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer whitespace-nowrap"
                      >
                        {existing ? 'Manage Registration' : 'Register Now'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab: My Registrations Table */}
      {activeTab === 'registrations' && (
        <section className="bg-white border border-[#E5E0D8]">
          {myRegistrationsLoading ? (
            <div className="p-8 text-sm text-[#57534E]">Loading registrations...</div>
          ) : myRegistrations.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-xl text-[#1C1917] mb-2">
                No exam registrations yet
              </p>
              <p className="text-sm text-[#57534E] mb-5">
                Select an open semester examination window to submit your subjects.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('exams')}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
              >
                View Open Exams
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E0D8] text-xs text-[#78716C] bg-[#FBF9F5]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Examination</th>
                    <th className="py-3 px-4 font-medium">Subjects</th>
                    <th className="py-3 px-4 font-medium">Fee</th>
                    <th className="py-3 px-4 font-medium">Hall Ticket</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBE6DF]">
                  {myRegistrations.map((reg) => {
                    const meta = getRegistrationStatusMeta(reg.status);
                    return (
                      <tr key={reg.id} className="hover:bg-[#FBF9F5]">
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#1C1917]">{reg.sessionTitle}</div>
                          <div className="text-xs text-[#78716C] font-mono tabular-nums">
                            {reg.academicTerm} · Submitted {formatTimestamp(reg.createdAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#44403C]">
                          {reg.selectedSubjects.length}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#44403C]">
                          {formatCurrency(reg.examFee)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#1E3A8A]">
                          {reg.hallTicketNumber || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`text-xs font-medium ${meta.colorClass}`}>
                            {meta.label}
                          </span>
                          {reg.adminRemarks && (
                            <p className="text-xs text-[#57534E] mt-0.5 max-w-xs truncate">
                              {reg.adminRemarks}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenHallTicket(reg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-[#F5F2EC] whitespace-nowrap cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              {reg.status === 'approved' ? 'Hall Ticket' : 'Receipt'}
                            </button>
                            {reg.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void handleWithdraw(reg)}
                                title="Withdraw pending registration"
                                className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2]/60 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab: Personalized Alerts */}
      {activeTab === 'alerts' && (
        <section className="border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
          {relevantAlerts.length === 0 ? (
            <p className="py-10 text-sm text-[#57534E]">
              You have no notifications matching your branch and semester.
            </p>
          ) : (
            relevantAlerts.map((notice) => {
              const isRead = readAlertIds.has(notice.id);
              return (
                <article
                  key={notice.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1">
                      <span
                        className={
                          notice.priority === 'high'
                            ? 'font-semibold text-[#991B1B]'
                            : 'font-medium text-[#1E3A8A]'
                        }
                      >
                        {getCategoryLabel(notice.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimestamp(notice.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={isRead ? 'text-[#78716C]' : 'font-semibold text-[#1E3A8A]'}>
                        {isRead ? 'Acknowledged' : 'Unread'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectNotice(notice)}
                      className="text-left cursor-pointer group"
                    >
                      <h3 className="font-serif text-lg font-medium text-[#1C1917] group-hover:text-[#1E3A8A]">
                        {notice.title}
                      </h3>
                      <p className="text-sm text-[#57534E] mt-1">{notice.summary}</p>
                    </button>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => void markAlertRead(notice.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectNotice(notice)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] cursor-pointer whitespace-nowrap"
                    >
                      Open
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Tab: Edit Profile */}
      {activeTab === 'profile' && (
        <section className="max-w-2xl bg-white border border-[#E5E0D8] p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-5">
            Update Academic Profile
          </h2>
          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">
                  Roll Number
                </label>
                <input
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono uppercase bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                >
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
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#D6D0C6]"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Batch Year</label>
                <input
                  type="text"
                  required
                  value={batchYear}
                  onChange={(e) => setBatchYear(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#D6D0C6]"
                />
              </div>
            </div>

            {profileError && (
              <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/60 border border-[#FECACA] p-3">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              disabled={profileSaving}
              className="px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
            >
              {profileSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}

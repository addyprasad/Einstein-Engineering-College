import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { usePortal } from './PortalContext';
import {
  ANNOUNCEMENT_CATEGORIES,
  DEPARTMENTS,
  type Announcement,
  type AnnouncementCategory,
  type DepartmentFilter,
  type ExamSession,
} from '../types';
import {
  formatCurrency,
  formatDateString,
  formatTimestamp,
  getCategoryLabel,
  getSessionStatusMeta,
} from '../lib/formatters';

export function NoticesView({
  onSelectNotice,
}: {
  onSelectNotice: (notice: Announcement) => void;
}) {
  const { user, announcements, announcementsLoading, readAlertIds, markAlertRead } =
    usePortal();

  const [queryText, setQueryText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnnouncementCategory>('all');
  const [deptFilter, setDeptFilter] = useState<DepartmentFilter>('All Departments');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return announcements.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (deptFilter !== 'All Departments' && a.department !== 'All Departments' && a.department !== deptFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q)
      );
    });
  }, [announcements, queryText, categoryFilter, deptFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-[#1C1917] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#78716C] mb-1">Einstein Engineering College</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            College Notifications & Alerts
          </h1>
          <p className="text-sm text-[#57534E] mt-2">
            Official examination circulars, deadline extensions, and campus announcements.
          </p>
        </div>
        <p className="text-xs font-mono text-[#57534E] tabular-nums">
          {filtered.length} notice{filtered.length === 1 ? '' : 's'} shown
        </p>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EEE6]">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-white text-[#1E3A8A] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            All
          </button>
          {ANNOUNCEMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as DepartmentFilter)}
            aria-label="Filter by department"
            className="h-10 px-3 text-sm bg-white border border-[#D6D0C6] text-[#1C1917]"
          >
            <option value="All Departments">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search notices..."
              className="h-10 w-full sm:w-64 pl-9 pr-3 text-sm bg-white border border-[#D6D0C6] text-[#1C1917] placeholder:text-[#A8A29E]"
            />
          </div>
        </div>
      </div>

      {announcementsLoading ? (
        <div className="divide-y divide-[#E5E0D8] border-t border-[#E5E0D8]">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="py-6 animate-pulse space-y-2">
              <div className="h-3 w-48 bg-[#EBE6DF]" />
              <div className="h-5 w-3/4 bg-[#EBE6DF]" />
              <div className="h-4 w-full bg-[#EBE6DF]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 border border-[#E5E0D8] bg-white text-center px-6">
          <p className="font-serif text-xl text-[#1C1917] mb-2">No matching notices</p>
          <p className="text-sm text-[#57534E]">
            Try clearing your search query or selecting a different category filter.
          </p>
        </div>
      ) : (
        <div className="border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
          {filtered.map((notice) => {
            const isRead = user ? readAlertIds.has(notice.id) : true;
            return (
              <article
                key={notice.id}
                className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1.5">
                    <span
                      className={
                        notice.priority === 'high' || notice.category === 'urgent'
                          ? 'font-semibold text-[#991B1B]'
                          : 'font-medium text-[#1E3A8A]'
                      }
                    >
                      {getCategoryLabel(notice.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.department}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {notice.semester === 'All'
                        ? 'All Semesters'
                        : `Sem ${notice.semester}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTimestamp(notice.createdAt)}
                    </span>
                    {user && !isRead && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#1E3A8A]">Unread</span>
                      </>
                    )}
                    {notice.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#1C1917]">Pinned</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="text-left group cursor-pointer"
                  >
                    <h2 className="font-serif text-xl font-medium text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors mb-1.5">
                      {notice.title}
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed max-w-3xl">
                      {notice.summary}
                    </p>
                  </button>
                </div>

                <div className="flex items-center gap-3 shrink-0 sm:pt-2">
                  {user && !isRead && (
                    <button
                      type="button"
                      onClick={() => void markAlertRead(notice.id)}
                      className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] whitespace-nowrap cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Read full notice
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export function ExamsCatalogView({
  onRegisterExam,
}: {
  onRegisterExam: (session: ExamSession) => void;
}) {
  const { examSessions, examSessionsLoading, myRegistrations } = usePortal();

  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'upcoming' | 'closed'>('all');
  const [deptFilter, setDeptFilter] = useState<DepartmentFilter>('All Departments');

  const regBySession = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of myRegistrations) map.set(r.sessionId, r.status);
    return map;
  }, [myRegistrations]);

  const filtered = useMemo(() => {
    return examSessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (
        deptFilter !== 'All Departments' &&
        s.department !== 'All Departments' &&
        s.department !== deptFilter
      ) {
        return false;
      }
      return true;
    });
  }, [examSessions, statusFilter, deptFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-[#1C1917] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#78716C] mb-1">Office of the Controller of Examinations</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Semester Examination Schedule
          </h1>
          <p className="text-sm text-[#57534E] mt-2">
            Browse open registration windows, prescribed subject lists, and fee schedules.
          </p>
        </div>
        <p className="text-xs font-mono text-[#57534E] tabular-nums">
          {filtered.length} session{filtered.length === 1 ? '' : 's'} listed
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2EEE6]">
          {(['all', 'open', 'upcoming', 'closed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {st === 'all' ? 'All Windows' : st}
            </button>
          ))}
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as DepartmentFilter)}
          aria-label="Filter exams by department"
          className="h-10 px-3 text-sm bg-white border border-[#D6D0C6] text-[#1C1917]"
        >
          <option value="All Departments">All Departments</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      {examSessionsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-[#E5E0D8] p-6 animate-pulse space-y-3">
              <div className="h-3 w-32 bg-[#EBE6DF]" />
              <div className="h-6 w-3/4 bg-[#EBE6DF]" />
              <div className="h-4 w-1/2 bg-[#EBE6DF]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 border border-[#E5E0D8] bg-white text-center px-6">
          <p className="font-serif text-xl text-[#1C1917] mb-2">No exam sessions found</p>
          <p className="text-sm text-[#57534E]">
            Check back soon or adjust your department and status filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((session) => {
            const meta = getSessionStatusMeta(session.status);
            const myStatus = regBySession.get(session.id);
            return (
              <div
                key={session.id}
                className="bg-white border border-[#E5E0D8] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-2">
                    <span className={`font-medium ${meta.colorClass}`}>{meta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{session.academicTerm}</span>
                    <span aria-hidden="true">·</span>
                    <span>Semester {session.semester}</span>
                  </div>
                  <h2 className="font-serif text-xl font-semibold text-[#1C1917] mb-1.5">
                    {session.title}
                  </h2>
                  <p className="text-sm text-[#57534E] mb-4">{session.department}</p>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs border-y border-[#EBE6DF] py-4 mb-4">
                    <div>
                      <dt className="text-[#78716C]">Registration Deadline</dt>
                      <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                        {formatDateString(session.registrationDeadline)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#78716C]">Examination Fee</dt>
                      <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                        {formatCurrency(session.examFee)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#78716C]">Examination Dates</dt>
                      <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                        {formatDateString(session.examStartDate)} —{' '}
                        {formatDateString(session.examEndDate)}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs text-[#78716C] mb-2">
                    Subjects ({session.subjects.length})
                  </p>
                  <ul className="text-xs text-[#44403C] space-y-1 mb-6">
                    {session.subjects.slice(0, 4).map((subj) => (
                      <li key={subj} className="truncate">
                        {subj}
                      </li>
                    ))}
                    {session.subjects.length > 4 && (
                      <li className="text-[#78716C]">
                        + {session.subjects.length - 4} more subject(s)
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-[#57534E]">
                    {myStatus ? `Status: ${myStatus}` : 'Not registered'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRegisterExam(session)}
                    disabled={session.status !== 'open' && !myStatus}
                    className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:bg-[#EBE6DF] disabled:text-[#78716C] transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    {myStatus ? 'Manage Registration' : 'Register Now'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

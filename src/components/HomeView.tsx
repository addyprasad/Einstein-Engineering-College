import { useState } from 'react';
import { ArrowRight, GraduationCap, ShieldCheck } from 'lucide-react';
import { usePortal } from './PortalContext';
import {
  formatCurrency,
  formatDateString,
  formatTimestamp,
  getCategoryLabel,
  getSessionStatusMeta,
} from '../lib/formatters';
import type { Announcement, ExamSession } from '../types';

const CAMPUS_HERO = '/src/assets/images/campus_hero_courtyard_1798038361523.jpg';
const EXAM_HALL_IMG = '/src/assets/images/engineering_exam_hall_1798038359338.jpg';
const LIBRARY_IMG = '/src/assets/images/college_library_atrium_1798038363712.jpg';

export function HomeView({
  onSelectNotice,
  onRegisterExam,
}: {
  onSelectNotice: (notice: Announcement) => void;
  onRegisterExam: (session: ExamSession) => void;
}) {
  const {
    user,
    isAdmin,
    openLoginModal,
    setActiveView,
    examSessions,
    examSessionsLoading,
    announcements,
    announcementsLoading,
    myRegistrations,
  } = usePortal();

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [hallImgFailed, setHallImgFailed] = useState(false);
  const [libImgFailed, setLibImgFailed] = useState(false);

  const openSessions = examSessions.filter((s) => s.status === 'open');
  const urgentAlerts = announcements.filter(
    (a) => a.priority === 'high' || a.category === 'urgent'
  );
  const featuredNotices = announcements.slice(0, 5);
  const registeredSessionIds = new Set(myRegistrations.map((r) => r.sessionId));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      {/* Urgent alert banner strip when live urgent notice exists */}
      {urgentAlerts.length > 0 && (
        <div className="border-b border-[#E5E0D8] py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#1C1917] min-w-0">
            <span className="font-semibold text-[#991B1B] shrink-0 whitespace-nowrap">
              Urgent Notice
            </span>
            <span aria-hidden="true" className="text-[#A8A29E]">
              ·
            </span>
            <span className="truncate">{urgentAlerts[0].title}</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectNotice(urgentAlerts[0])}
            className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Read notice
          </button>
        </div>
      )}

      {/* Editorial Institutional Hero Split */}
      <section className="pt-10 sm:pt-14 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs text-[#57534E] mb-4">
            Academic Portal · Office of the Controller of Examinations
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-semibold text-[#1C1917] leading-[1.1] tracking-tight mb-5">
            Semester examinations and official campus notices in one record.
          </h1>
          <p className="text-base text-[#44403C] leading-relaxed max-w-xl mb-8">
            Register for upcoming Einstein Engineering College semester examinations, track
            hall ticket approvals, and receive timely departmental circulars directly from the
            college office.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => openLoginModal('student')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  Student Login
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('admin')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  College Admin Login
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveView(isAdmin ? 'admin' : 'student')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAdmin ? 'Open Admin Console' : 'Open Student Portal'}
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView(isAdmin ? 'student' : 'notices')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#D6D0C6] bg-white text-[#1C1917] hover:bg-[#F5F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAdmin ? 'View Student Portal' : 'Browse Notices'}
                </button>
              </>
            )}
          </div>

          <p className="mt-6 text-xs text-[#78716C]">
            Established academic governance · Six undergraduate engineering departments
          </p>
        </div>

        <figure className="lg:col-span-6 flex flex-col">
          <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] lg:min-h-[420px] bg-[#EBE6DF] overflow-hidden">
            {!heroImgFailed ? (
              <img
                src={CAMPUS_HERO}
                alt="Einstein Engineering College main academic building and courtyard at golden hour"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EBE6DF] to-[#D6CEBE]">
                <p className="font-serif text-xl text-[#1C1917]">Einstein Engineering College</p>
                <p className="text-xs text-[#57534E] mt-1">Main Academic Quadrangle</p>
              </div>
            )}
          </div>
          <figcaption className="text-xs font-serif italic text-[#78716C] mt-2.5">
            Fig. 1 — Main Academic Hall and Quadrangle, Einstein Engineering College.
          </figcaption>
        </figure>
      </section>

      {/* Operational Utility Strip (full-width row below hero split) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E5E0D8] bg-white">
        <div className="p-5 sm:p-6 border-b lg:border-b-0 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Open Exam Windows</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
            {examSessionsLoading ? '—' : openSessions.length}
          </p>
        </div>
        <div className="p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">Active Circulars</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
            {announcementsLoading ? '—' : announcements.length}
          </p>
        </div>
        <div className="p-5 sm:p-6 border-r border-[#E5E0D8]">
          <p className="text-xs text-[#78716C] mb-1">High-Priority Alerts</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#991B1B] tabular-nums">
            {announcementsLoading ? '—' : urgentAlerts.length}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#78716C] mb-1">Current Academic Term</p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tabular-nums">
            Winter 2026
          </p>
        </div>
      </section>

      {/* Dual Asymmetric Section: Exam Registration Ledger + Notice Board */}
      <section className="pt-14 sm:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Official Notice Board (7 cols) */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#1C1917]">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Official Notice Board
              </h2>
              <p className="text-sm text-[#57534E] mt-1">
                Live circulars, urgent alerts, and departmental schedules.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('notices')}
              className="text-sm font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              All notices
            </button>
          </div>

          {announcementsLoading ? (
            <div className="divide-y divide-[#E5E0D8]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-5 animate-pulse space-y-2">
                  <div className="h-3 w-36 bg-[#EBE6DF]" />
                  <div className="h-5 w-4/5 bg-[#EBE6DF]" />
                  <div className="h-4 w-full bg-[#EBE6DF]" />
                </div>
              ))}
            </div>
          ) : featuredNotices.length === 0 ? (
            <div className="py-12 border-b border-[#E5E0D8] text-sm text-[#57534E]">
              No college announcements have been published yet.
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className="ml-2 text-[#1E3A8A] font-medium underline cursor-pointer"
                >
                  Open Admin Console to publish the first notice
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E5E0D8]">
              {featuredNotices.map((notice) => (
                <article key={notice.id} className="py-5 group">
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
                    <span className="font-mono tabular-nums">
                      {formatTimestamp(notice.createdAt)}
                    </span>
                    {notice.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1C1917] font-medium">Pinned</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(notice)}
                    className="text-left w-full cursor-pointer"
                  >
                    <h3 className="font-serif text-lg sm:text-xl font-medium text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors mb-1.5">
                      {notice.title}
                    </h3>
                    <p className="text-sm text-[#57534E] leading-relaxed line-clamp-2">
                      {notice.summary}
                    </p>
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right: Active Semester Examinations (5 cols) */}
        <div className="lg:col-span-5">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#1C1917]">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Semester Exams
              </h2>
              <p className="text-sm text-[#57534E] mt-1">
                Active and upcoming examination windows.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('exams')}
              className="text-sm font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Schedule
            </button>
          </div>

          {examSessionsLoading ? (
            <div className="divide-y divide-[#E5E0D8]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-5 animate-pulse space-y-2">
                  <div className="h-3 w-28 bg-[#EBE6DF]" />
                  <div className="h-5 w-4/5 bg-[#EBE6DF]" />
                  <div className="h-4 w-2/3 bg-[#EBE6DF]" />
                </div>
              ))}
            </div>
          ) : examSessions.length === 0 ? (
            <div className="py-12 border-b border-[#E5E0D8] text-sm text-[#57534E]">
              No examination sessions are scheduled yet.
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className="ml-2 text-[#1E3A8A] font-medium underline cursor-pointer"
                >
                  Create an exam session in Admin Console
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E5E0D8]">
              {examSessions.slice(0, 4).map((session) => {
                const statusMeta = getSessionStatusMeta(session.status);
                const alreadyRegistered = registeredSessionIds.has(session.id);
                return (
                  <div key={session.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1.5">
                      <span className={`font-medium ${statusMeta.colorClass}`}>
                        {statusMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Semester {session.semester}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(session.examFee)}
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-medium text-[#1C1917] mb-1">
                      {session.title}
                    </h3>
                    <p className="text-xs text-[#57534E] font-mono tabular-nums mb-3">
                      {session.department} · Deadline {formatDateString(session.registrationDeadline)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onRegisterExam(session)}
                      disabled={session.status !== 'open' && !alreadyRegistered}
                      className="text-xs font-medium text-[#1E3A8A] hover:underline disabled:text-[#A8A29E] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      {alreadyRegistered
                        ? 'View or manage registration'
                        : session.status === 'open'
                          ? 'Register for exam'
                          : 'Registration not open'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Institutional Academic Standards Section with Editorial Photography */}
      <section className="pt-16 sm:pt-20 border-t border-[#E5E0D8] mt-16 grid grid-cols-1 md:grid-cols-2 gap-10">
        <figure className="flex flex-col">
          <div className="aspect-[4/3] bg-[#EBE6DF] overflow-hidden mb-3">
            {!hallImgFailed ? (
              <img
                src={EXAM_HALL_IMG}
                alt="Bright sunlit examination hall inside Einstein Engineering College"
                referrerPolicy="no-referrer"
                onError={() => setHallImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EBE6DF] text-sm text-[#57534E]">
                Examination Hall Block
              </div>
            )}
          </div>
          <figcaption className="text-xs font-serif italic text-[#78716C] mb-2">
            Fig. 2 — East Wing Lecture and Examination Hall.
          </figcaption>
          <h3 className="font-serif text-xl font-medium text-[#1C1917] mb-1.5">
            Online Registration & Verified Hall Tickets
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Students submit subject selections and fee references online once per exam session.
            Approved candidates receive an official, printable hall ticket number tied directly
            to their roll number.
          </p>
        </figure>

        <figure className="flex flex-col">
          <div className="aspect-[4/3] bg-[#EBE6DF] overflow-hidden mb-3">
            {!libImgFailed ? (
              <img
                src={LIBRARY_IMG}
                alt="Central library reading atrium at Einstein Engineering College"
                referrerPolicy="no-referrer"
                onError={() => setLibImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EBE6DF] text-sm text-[#57534E]">
                Central Library Reading Atrium
              </div>
            )}
          </div>
          <figcaption className="text-xs font-serif italic text-[#78716C] mb-2">
            Fig. 3 — Central Library Reading Atrium, open extended hours during exam weeks.
          </figcaption>
          <h3 className="font-serif text-xl font-medium text-[#1C1917] mb-1.5">
            Targeted Alerts Without Clutter
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Department chairs and the Controller of Examinations publish notices scoped to your
            exact branch and semester so urgent deadline extensions and practical schedules never
            get buried.
          </p>
        </figure>
      </section>
    </main>
  );
}

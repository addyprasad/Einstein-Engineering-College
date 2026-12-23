import { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalProvider, usePortal } from './components/PortalContext';
import { TopBar } from './components/TopBar';
import { LoginModal } from './components/LoginModal';
import { NoticeModal } from './components/NoticeModal';
import { HallTicketModal } from './components/HallTicketModal';
import { ExamRegistrationModal } from './components/ExamRegistrationModal';
import { HomeView } from './components/HomeView';
import { ExamsCatalogView, NoticesView } from './components/PublicCatalogViews';
import { StudentPortalView } from './components/StudentPortalView';
import { AdminConsoleView } from './components/AdminConsoleView';
import type { Announcement, ExamRegistration, ExamSession } from './types';

function PortalShell() {
  const {
    user,
    activeView,
    setActiveView,
    openLoginModal,
    examSessions,
    myRegistrations,
    markAlertRead,
    toast,
  } = usePortal();

  const [selectedNotice, setSelectedNotice] = useState<Announcement | null>(null);
  const [selectedExam, setSelectedExam] = useState<ExamSession | null>(null);
  const [selectedTicketReg, setSelectedTicketReg] = useState<ExamRegistration | null>(null);

  const handleSelectNotice = (notice: Announcement) => {
    setSelectedNotice(notice);
    if (user) {
      void markAlertRead(notice.id);
    }
  };

  const handleRegisterExam = (session: ExamSession) => {
    if (!user) {
      openLoginModal('student');
      return;
    }
    setSelectedExam(session);
  };

  const existingForSelectedExam = selectedExam
    ? myRegistrations.find((r) => r.sessionId === selectedExam.id)
    : undefined;

  const sessionForSelectedTicket = selectedTicketReg
    ? examSessions.find((s) => s.id === selectedTicketReg.sessionId)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <TopBar />

      <div className="flex-1">
        {activeView === 'home' && (
          <HomeView
            onSelectNotice={handleSelectNotice}
            onRegisterExam={handleRegisterExam}
          />
        )}
        {activeView === 'notices' && (
          <NoticesView onSelectNotice={handleSelectNotice} />
        )}
        {activeView === 'exams' && (
          <ExamsCatalogView onRegisterExam={handleRegisterExam} />
        )}
        {activeView === 'student' && (
          <StudentPortalView
            onSelectNotice={handleSelectNotice}
            onRegisterExam={handleRegisterExam}
            onOpenHallTicket={(reg) => setSelectedTicketReg(reg)}
          />
        )}
        {activeView === 'admin' && (
          <AdminConsoleView onOpenHallTicket={(reg) => setSelectedTicketReg(reg)} />
        )}
      </div>

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-[#E5E0D8] bg-[#F5F2EC] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
          <div>
            <p className="font-serif text-sm font-medium text-[#1C1917]">
              Einstein Engineering College
            </p>
            <p className="mt-0.5">
              Office of the Controller of Examinations · © {new Date().getFullYear()} All rights
              reserved.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('exams')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Exam Schedule
            </button>
            <button
              type="button"
              onClick={() => setActiveView('notices')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Official Notices
            </button>
            <button
              type="button"
              onClick={() => openLoginModal('student')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => openLoginModal('admin')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Admin Login
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LoginModal />
      <NoticeModal
        announcement={selectedNotice}
        onClose={() => setSelectedNotice(null)}
      />
      <ExamRegistrationModal
        session={selectedExam}
        existingRegistration={existingForSelectedExam}
        onClose={() => setSelectedExam(null)}
      />
      <HallTicketModal
        registration={selectedTicketReg}
        session={sessionForSelectedTicket}
        onClose={() => setSelectedTicketReg(null)}
      />

      {/* Toast confirmation banner */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 text-sm font-medium border shadow-sm transition-opacity ${
            toast.tone === 'success'
              ? 'bg-white border-[#14532D] text-[#14532D]'
              : toast.tone === 'error'
                ? 'bg-white border-[#991B1B] text-[#991B1B]'
                : 'bg-white border-[#1E3A8A] text-[#1E3A8A]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalProvider>
        <PortalShell />
      </PortalProvider>
    </ErrorBoundary>
  );
}

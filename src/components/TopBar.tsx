import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { usePortal } from './PortalContext';
import type { AppView } from '../types';

export function TopBar() {
  const {
    user,
    isAdmin,
    activeView,
    setActiveView,
    openLoginModal,
    signOut,
    unreadAlertCount,
  } = usePortal();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (view: AppView) => {
    setActiveView(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { label: string; view: AppView }[] = [
    { label: 'Overview', view: 'home' },
    { label: 'Exams', view: 'exams' },
    {
      label:
        user && unreadAlertCount > 0 ? `Notices (${unreadAlertCount})` : 'Notices',
      view: 'notices',
    },
    ...(user ? [{ label: 'Student Portal', view: 'student' as AppView }] : []),
    ...(isAdmin ? [{ label: 'Admin Console', view: 'admin' as AppView }] : []),
  ];

  const handlePrimaryClick = () => {
    if (user) {
      navigate(isAdmin && activeView !== 'admin' ? 'admin' : 'student');
    } else {
      openLoginModal('student');
    }
  };

  const primaryLabel = user ? (isAdmin ? 'Admin Console' : 'My Portal') : 'Sign In';

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1E3A8A] transition-colors"
        >
          Einstein Engineering College
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
          {navItems.map((item) => {
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate(item.view)}
                className={`whitespace-nowrap shrink-0 pb-0.5 cursor-pointer transition-colors border-b ${
                  active
                    ? 'text-[#1E3A8A] border-[#1E3A8A]'
                    : 'border-transparent hover:text-[#1C1917] hover:border-[#D6D0C6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="hidden md:flex items-center shrink-0">
          {user && activeView === (isAdmin ? 'admin' : 'student') ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 text-sm font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePrimaryClick}
              className="px-4 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {primaryLabel}
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 text-[#1C1917] hover:bg-[#EBE6DF] transition-colors shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E0D8] bg-[#FBF9F5] px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate(item.view)}
                className={`block w-full text-left py-2.5 text-sm font-medium border-b border-[#EBE6DF] ${
                  active ? 'text-[#1E3A8A]' : 'text-[#44403C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-3 flex flex-col gap-2">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openLoginModal('student');
                  }}
                  className="w-full py-2.5 text-sm font-medium bg-[#1E3A8A] text-white"
                >
                  Student Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openLoginModal('admin');
                  }}
                  className="w-full py-2.5 text-sm font-medium border border-[#D6D0C6] text-[#1C1917] bg-white"
                >
                  College Admin Login
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOut();
                }}
                className="w-full py-2.5 text-sm font-medium border border-[#D6D0C6] text-[#1C1917] bg-white"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

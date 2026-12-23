import { useEffect, useState } from 'react';
import { GraduationCap, ShieldCheck, X } from 'lucide-react';
import { usePortal } from './PortalContext';
import type { LoginIntent } from '../types';

export function LoginModal() {
  const {
    loginModalOpen,
    loginIntent,
    closeLoginModal,
    signInWithGoogle,
    authError,
    clearAuthError,
    user,
    setActiveView,
  } = usePortal();

  const [selectedRole, setSelectedRole] = useState<LoginIntent>(loginIntent);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (loginModalOpen) {
      setSelectedRole(loginIntent);
    }
  }, [loginModalOpen, loginIntent]);

  if (!loginModalOpen) return null;

  const activeRole: LoginIntent = selectedRole;

  const handleRoleSwitch = (next: LoginIntent) => {
    setSelectedRole(next);
    clearAuthError();
  };

  const handleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle(activeRole);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="bg-white border border-[#E5E0D8] w-full max-w-md p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={closeLoginModal}
          aria-label="Close sign-in dialog"
          className="absolute top-5 right-5 p-1.5 text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs text-[#57534E] mb-2">Einstein Engineering College</p>
        <h2
          id="login-modal-title"
          className="font-serif text-2xl font-semibold text-[#1C1917] mb-2"
        >
          Portal Sign In
        </h2>
        <p className="text-sm text-[#57534E] leading-relaxed mb-6">
          Choose your workspace to register for semester examinations or manage college circulars.
        </p>

        {/* Segmented interactive role selector */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F2EC] mb-6">
          <button
            type="button"
            onClick={() => handleRoleSwitch('student')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeRole === 'student'
                ? 'bg-white text-[#1E3A8A] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            Student
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('admin')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeRole === 'admin'
                ? 'bg-white text-[#1E3A8A] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            College Admin
          </button>
        </div>

        <div className="border-y border-[#EBE6DF] py-4 mb-6 text-sm text-[#44403C] leading-relaxed">
          {activeRole === 'student' ? (
            <p>
              Sign in with your Google account to create your academic profile, register for open
              semester exams, download hall tickets, and track unread college notices.
            </p>
          ) : (
            <p>
              Sign in with an authorized Controller of Examinations or college administrator Google
              account to publish exam windows, approve student registrations, and issue official
              alerts.
            </p>
          )}
        </div>

        {authError && (
          <div className="mb-5 p-3.5 bg-[#FEE2E2]/60 border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
            <p className="font-medium mb-1">Access check</p>
            <p>{authError}</p>
            {user && activeRole === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  closeLoginModal();
                  setActiveView('student');
                }}
                className="mt-2 underline font-medium text-[#1E3A8A] cursor-pointer"
              >
                Continue to Student Portal instead
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSignIn()}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#1E3A8A] text-white text-sm font-medium hover:bg-[#172D6B] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          {submitting
            ? 'Opening Google Sign-In...'
            : activeRole === 'admin'
              ? 'Continue as College Admin'
              : 'Continue as Student'}
        </button>

        <p className="mt-4 text-xs text-[#78716C] text-center">
          Verified Google authentication · Role permissions enforced on the server
        </p>
      </div>
    </div>
  );
}

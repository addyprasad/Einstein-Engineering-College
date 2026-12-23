import { Printer, X } from 'lucide-react';
import { formatCurrency, formatDateString, formatTimestamp } from '../lib/formatters';
import type { ExamRegistration, ExamSession } from '../types';

export function HallTicketModal({
  registration,
  session,
  onClose,
}: {
  registration: ExamRegistration | null;
  session: ExamSession | undefined;
  onClose: () => void;
}) {
  if (!registration) return null;

  const isApproved = registration.status === 'approved' && Boolean(registration.hallTicketNumber);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="print-surface bg-white border border-[#D6D0C6] w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-10 relative">
        <div className="no-print absolute top-5 right-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hall ticket"
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-b border-[#1C1917] pb-5 mb-6 pr-24">
          <p className="text-xs text-[#57534E] mb-1">Office of the Controller of Examinations</p>
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Einstein Engineering College
          </h2>
          <p className="text-sm font-medium text-[#1E3A8A] mt-1">
            {isApproved ? 'Official Examination Hall Ticket' : 'Exam Registration Receipt'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm pb-6 border-b border-[#E5E0D8] mb-6">
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">Candidate Name</p>
            <p className="font-semibold text-[#1C1917]">{registration.studentName}</p>
          </div>
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">Roll Number</p>
            <p className="font-mono font-medium text-[#1C1917] tabular-nums">
              {registration.rollNumber}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">Department</p>
            <p className="text-[#1C1917]">{registration.department}</p>
          </div>
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">Semester / Term</p>
            <p className="text-[#1C1917] tabular-nums">
              Semester {registration.semester} · {registration.academicTerm}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">
              {isApproved ? 'Hall Ticket Number' : 'Registration Status'}
            </p>
            <p className="font-mono font-semibold text-[#1E3A8A] tabular-nums">
              {isApproved ? registration.hallTicketNumber : registration.status.toUpperCase()}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C] mb-0.5">Fee & Reference</p>
            <p className="font-mono text-[#1C1917] tabular-nums">
              {formatCurrency(registration.examFee)} · {registration.paymentReference || 'Pending'}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-xs text-[#78716C] mb-1">Examination Session</p>
          <p className="font-serif text-lg font-medium text-[#1C1917]">{registration.sessionTitle}</p>
          {session && (
            <p className="text-xs font-mono text-[#57534E] mt-1 tabular-nums">
              Dates: {formatDateString(session.examStartDate)} to{' '}
              {formatDateString(session.examEndDate)}
            </p>
          )}
        </div>

        <div className="mb-6">
          <p className="text-xs text-[#78716C] mb-2">
            Registered Subjects ({registration.selectedSubjects.length})
          </p>
          <div className="border-t border-[#E5E0D8] divide-y divide-[#E5E0D8]">
            {registration.selectedSubjects.map((subject, idx) => (
              <div key={subject} className="py-2.5 flex items-baseline gap-4 text-sm">
                <span className="font-mono text-xs text-[#78716C] tabular-nums w-6">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[#1C1917]">{subject}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-[#57534E] leading-relaxed border-t border-[#E5E0D8] pt-4 space-y-1.5">
          <p>
            {session?.instructions ||
              'Bring this printed document along with your original Einstein Engineering College identity card 25 minutes before examination commencement.'}
          </p>
          {registration.adminRemarks && (
            <p className="text-[#1C1917]">
              <span className="font-medium">Office Remarks:</span> {registration.adminRemarks}
            </p>
          )}
          <p className="font-mono text-[#78716C] pt-2 tabular-nums">
            Submitted: {formatTimestamp(registration.createdAt)} · Email: {registration.studentEmail}
          </p>
        </div>
      </div>
    </div>
  );
}

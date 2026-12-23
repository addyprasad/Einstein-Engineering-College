import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { cleanText } from '../lib/validators';
import { formatCurrency, formatDateString } from '../lib/formatters';
import { usePortal } from './PortalContext';
import { FIELD_LIMITS, type ExamRegistration, type ExamSession } from '../types';

export function ExamRegistrationModal({
  session,
  existingRegistration,
  onClose,
}: {
  session: ExamSession | null;
  existingRegistration: ExamRegistration | undefined;
  onClose: () => void;
}) {
  const { user, studentProfile, setActiveView, showToast } = usePortal();

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [paymentReference, setPaymentReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!session) return;
    if (existingRegistration) {
      setSelectedSubjects(existingRegistration.selectedSubjects);
      setPaymentReference(existingRegistration.paymentReference);
    } else {
      setSelectedSubjects([...session.subjects]);
      setPaymentReference('');
    }
    setError(null);
  }, [session, existingRegistration]);

  if (!session || !user) return null;

  const isLocked =
    existingRegistration !== undefined && existingRegistration.status !== 'pending';

  const toggleSubject = (subject: string) => {
    if (isLocked) return;
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!studentProfile) {
      setError('Please complete your Student Profile before registering for an exam.');
      return;
    }
    if (selectedSubjects.length < 1) {
      setError('Select at least one subject to register for this examination.');
      return;
    }
    if (selectedSubjects.length > FIELD_LIMITS.maxSubjects) {
      setError(`You can select at most ${FIELD_LIMITS.maxSubjects} subjects.`);
      return;
    }

    const registrationId = `${session.id}_${user.uid}`;
    const cleanRef = cleanText(paymentReference, FIELD_LIMITS.paymentReference);
    setSubmitting(true);

    try {
      if (existingRegistration) {
        await updateDoc(doc(db, 'registrations', registrationId), {
          selectedSubjects,
          paymentReference: cleanRef,
          updatedAt: serverTimestamp(),
        });
        showToast('Exam registration updated.', 'success');
      } else {
        await setDoc(doc(db, 'registrations', registrationId), {
          id: registrationId,
          sessionId: session.id,
          sessionTitle: cleanText(session.title, FIELD_LIMITS.title),
          academicTerm: cleanText(session.academicTerm, FIELD_LIMITS.academicTerm),
          studentUid: user.uid,
          studentEmail: user.email ?? studentProfile.email,
          studentName: studentProfile.fullName,
          rollNumber: studentProfile.rollNumber,
          department: studentProfile.department,
          semester: studentProfile.semester,
          selectedSubjects,
          examFee: Number(session.examFee),
          paymentReference: cleanRef,
          hallTicketNumber: '',
          status: 'pending',
          adminRemarks: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Semester exam registration submitted for college review.', 'success');
      }
      onClose();
    } catch (err) {
      setSubmitting(false);
      handleFirestoreError(err, OperationType.WRITE, `registrations/${registrationId}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#E5E0D8] w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close registration dialog"
          className="absolute top-5 right-5 p-1.5 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs text-[#78716C] mb-1">
          {session.academicTerm} · Semester {session.semester}
        </p>
        <h2 className="font-serif text-2xl font-semibold text-[#1C1917] pr-8 mb-2">
          {existingRegistration ? 'Exam Registration Details' : 'Semester Exam Registration'}
        </h2>
        <p className="text-sm text-[#57534E] mb-5">{session.title}</p>

        {!studentProfile ? (
          <div className="border border-[#E5E0D8] bg-[#FBF9F5] p-5 text-sm text-[#44403C]">
            <p className="font-medium text-[#1C1917] mb-2">Student profile required</p>
            <p className="mb-4">
              Before registering for semester exams, please save your Roll Number, Department,
              and Semester in your Student Portal profile.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                setActiveView('student');
              }}
              className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] cursor-pointer"
            >
              Complete Student Profile
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-xs border-y border-[#EBE6DF] py-3.5">
              <div>
                <span className="text-[#78716C] block">Candidate</span>
                <span className="font-medium text-[#1C1917]">{studentProfile.fullName}</span>
              </div>
              <div>
                <span className="text-[#78716C] block">Roll Number</span>
                <span className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {studentProfile.rollNumber}
                </span>
              </div>
              <div>
                <span className="text-[#78716C] block">Exam Fee</span>
                <span className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {formatCurrency(session.examFee)}
                </span>
              </div>
              <div>
                <span className="text-[#78716C] block">Deadline</span>
                <span className="font-mono text-[#1C1917] tabular-nums">
                  {formatDateString(session.registrationDeadline)}
                </span>
              </div>
            </div>

            {isLocked && (
              <div className="p-3.5 bg-[#F5F2EC] text-xs text-[#44403C]">
                This registration has been reviewed ({existingRegistration.status}) and can no
                longer be modified. Contact the Controller of Examinations office for changes.
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#1C1917] mb-2">
                Select Subjects ({selectedSubjects.length}/{session.subjects.length})
              </label>
              <div className="border border-[#E5E0D8] divide-y divide-[#E5E0D8]">
                {session.subjects.map((subject) => {
                  const checked = selectedSubjects.includes(subject);
                  return (
                    <label
                      key={subject}
                      className={`flex items-center gap-3 px-3.5 py-2.5 text-sm ${
                        isLocked ? 'cursor-default opacity-80' : 'cursor-pointer hover:bg-[#FBF9F5]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isLocked}
                        onChange={() => toggleSubject(subject)}
                        className="accent-[#1E3A8A] w-4 h-4 shrink-0"
                      />
                      <span className="text-[#1C1917]">{subject}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="payment-ref"
                className="block text-xs font-medium text-[#1C1917] mb-1.5"
              >
                Fee Payment Reference / UTR Number
              </label>
              <input
                id="payment-ref"
                type="text"
                disabled={isLocked}
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                maxLength={FIELD_LIMITS.paymentReference}
                placeholder="e.g. UPI-601294837261 or Challan #418"
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#D6D0C6] text-[#1C1917] disabled:bg-[#F5F2EC]"
              />
              <p className="text-xs text-[#78716C] mt-1">
                Optional during draft submission; recommended before admin verification.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-[#FEE2E2]/60 border border-[#FECACA] text-xs text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-[#FBF9F5] cursor-pointer"
              >
                {isLocked ? 'Close' : 'Cancel'}
              </button>
              {!isLocked && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172D6B] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : existingRegistration
                      ? 'Update Registration'
                      : 'Submit Registration'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

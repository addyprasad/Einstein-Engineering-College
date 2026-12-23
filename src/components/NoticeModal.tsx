import { Check, X } from 'lucide-react';
import { usePortal } from './PortalContext';
import { formatTimestampWithTime, getCategoryLabel } from '../lib/formatters';
import type { Announcement } from '../types';

export function NoticeModal({
  announcement,
  onClose,
}: {
  announcement: Announcement | null;
  onClose: () => void;
}) {
  const { user, readAlertIds, markAlertRead, markAlertUnread } = usePortal();

  if (!announcement) return null;

  const isRead = readAlertIds.has(announcement.id);

  const handleToggleRead = async () => {
    if (isRead) {
      await markAlertUnread(announcement.id);
    } else {
      await markAlertRead(announcement.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#E5E0D8] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notice"
          className="absolute top-5 right-5 p-1.5 text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-3 pr-8">
          <span
            className={
              announcement.priority === 'high' || announcement.category === 'urgent'
                ? 'font-semibold text-[#991B1B]'
                : 'font-medium text-[#1E3A8A]'
            }
          >
            {announcement.priority === 'high' ? 'High Priority' : getCategoryLabel(announcement.category)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{getCategoryLabel(announcement.category)}</span>
          <span aria-hidden="true">·</span>
          <span>{announcement.department}</span>
          <span aria-hidden="true">·</span>
          <span>
            {announcement.semester === 'All'
              ? 'All Semesters'
              : `Semester ${announcement.semester}`}
          </span>
        </div>

        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-snug mb-3 pr-8">
          {announcement.title}
        </h2>

        <p className="text-xs font-mono text-[#78716C] tabular-nums pb-5 border-b border-[#EBE6DF] mb-6">
          Published {formatTimestampWithTime(announcement.createdAt)} · Issued by{' '}
          {announcement.publishedByName}
        </p>

        <p className="text-base font-medium text-[#1C1917] leading-relaxed mb-4">
          {announcement.summary}
        </p>

        <div className="text-sm sm:text-[15px] text-[#44403C] leading-[1.75] whitespace-pre-line mb-8 max-w-prose">
          {announcement.body}
        </div>

        <div className="pt-5 border-t border-[#EBE6DF] flex flex-wrap items-center justify-between gap-3">
          {user ? (
            <button
              type="button"
              onClick={() => void handleToggleRead()}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isRead
                  ? 'border-[#D6D0C6] text-[#44403C] hover:bg-[#FBF9F5]'
                  : 'bg-[#1E3A8A] border-[#1E3A8A] text-white hover:bg-[#172D6B]'
              }`}
            >
              <Check className="w-4 h-4" />
              {isRead ? 'Acknowledged (Mark Unread)' : 'Acknowledge Notice'}
            </button>
          ) : (
            <span className="text-xs text-[#78716C]">
              Sign in as a student to track acknowledged notices.
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-[#D6D0C6] text-[#1C1917] hover:bg-[#FBF9F5] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

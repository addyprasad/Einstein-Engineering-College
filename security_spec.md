# Security Specification — Einstein Engineering College Portal

## 1. Data Invariants & Master Sources of Truth
1. **Admin Authority (`/admins/{uid}`)**: Only verified `adityaprasadp233@gmail.com` (`email_verified == true`) or accounts explicitly listed in `/admins/{uid}` hold administrator privileges. Clients can never self-assign admin status.
2. **Student PII Isolation (`/students/{uid}`)**: Only the owning student (`request.auth.uid == uid`) or a verified admin may read a student profile. Blanket `isSignedIn()` reads are forbidden.
3. **Read Receipts (`/students/{uid}/readAlerts/{announcementId}`)**: Owned exclusively by `uid`; creating a receipt requires the referenced announcement to exist.
4. **Exam Sessions (`/examSessions/{sessionId}`)**: Publicly readable catalog of exam schedules (zero PII). Only verified admins may create, modify, or delete sessions.
5. **Exam Registrations (`/registrations/{registrationId}`)**:
   - Deterministic ID `sessionId + '_' + studentUid` prevents duplicate registrations.
   - Creation requires an existing `examSessions/{sessionId}` document whose `status == 'open'`.
   - Students can only create registrations with `status == 'pending'`, `hallTicketNumber == ''`, and `adminRemarks == ''`.
   - Students can only read their own registrations and edit `selectedSubjects` / `paymentReference` while status remains `pending`.
   - Only verified admins can approve/reject registrations, issue `hallTicketNumber`, or update `adminRemarks`.
6. **Announcements (`/announcements/{announcementId}`)**: Publicly readable official circulars (zero PII). Only verified admins may publish, pin, edit, or delete announcements.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.
8. **Payload Bounds**: Every string and list enforces explicit min/max bounds and regex checks on IDs.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-assigned Admin**: Student writes `/admins/{theirUid}` to gain admin privileges.
2. **Unverified Admin Spoof**: Token has `email: "adityaprasadp233@gmail.com"` with `email_verified: false`.
3. **Shadow Field Injection on Student**: Student creates `/students/{uid}` with extra field `isAdmin: true`.
4. **Cross-Student PII Read**: Student A calls `get` on `/students/{studentBUid}`.
5. **Unscoped Registrations List**: Student A queries `/registrations` without `where('studentUid', '==', uid)`.
6. **Auto-Approved Registration**: Student creates registration with `status: "approved"` and forged `hallTicketNumber: "EEC-2026-0001"`.
7. **Register for Closed Exam**: Student creates registration referencing a session with `status: "closed"`.
8. **Orphaned Registration**: Student creates registration referencing non-existent `sessionId: "fake_session_999"`.
9. **Student Modifies Approved Registration**: Student attempts to edit `selectedSubjects` after `status == "approved"`.
10. **Student Publishes Fake Urgent Alert**: Non-admin creates `/announcements/fake_alert`.
11. **Oversized Subject Array / Value Poisoning**: Payload supplies `selectedSubjects` with 25 elements or non-string element `[123]`.
12. **Client-Spoofed Timestamp / ID Poisoning**: Document ID contains spaces/slashes or `createdAt` is a client string instead of `request.time`.

## 3. Red Team Audit Matrix
| Collection | Identity Spoofing | State Shortcutting | Resource Poisoning | Shadow Update | PII Exposure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/admins/{uid}` | Blocked (`isAdmin()`) | N/A | Blocked (`isValidId`, `.size()`) | Blocked (`hasOnly`) | Blocked (admin-only read) |
| `/students/{uid}` | Blocked (`uid == auth.uid`) | N/A | Blocked (`isValidId`, `.size()`) | Blocked (`hasOnly`) | Blocked (owner or admin) |
| `/students/{uid}/readAlerts/{id}` | Blocked (`uid == auth.uid`) | N/A | Blocked (`exists(announcement)`) | Blocked (`hasOnly`) | Blocked (owner-only) |
| `/examSessions/{sessionId}` | Blocked (`isAdmin()`) | Blocked (`enum`) | Blocked (`subjects.size() <= 12`) | Blocked (`hasOnly`) | None (public schedule) |
| `/registrations/{registrationId}` | Blocked (`studentUid == auth.uid`) | Blocked (`pending` on create) | Blocked (`selectedSubjects.size() <= 12`) | Blocked (`affectedKeys().hasOnly`) | Blocked (owner or admin) |
| `/announcements/{announcementId}` | Blocked (`isAdmin()`) | Blocked (`enum`) | Blocked (`.size()` on all strings) | Blocked (`hasOnly`) | None (public circular) |

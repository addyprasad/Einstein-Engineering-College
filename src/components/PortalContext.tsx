import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  FIELD_LIMITS,
  type AdminRecord,
  type Announcement,
  type AppView,
  type Department,
  type ExamRegistration,
  type ExamSession,
  type LoginIntent,
  type StudentProfile,
} from '../types';
import { cleanText } from '../lib/validators';

interface PortalContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminRecord: AdminRecord | null;
  studentProfile: StudentProfile | null;
  studentProfileLoading: boolean;
  examSessions: ExamSession[];
  examSessionsLoading: boolean;
  announcements: Announcement[];
  announcementsLoading: boolean;
  myRegistrations: ExamRegistration[];
  myRegistrationsLoading: boolean;
  readAlertIds: Set<string>;
  unreadAlertCount: number;
  urgentUnreadCount: number;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  loginModalOpen: boolean;
  loginIntent: LoginIntent;
  openLoginModal: (intent?: LoginIntent) => void;
  closeLoginModal: () => void;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: (intent: LoginIntent) => Promise<void>;
  signOut: () => Promise<void>;
  saveStudentProfile: (input: {
    fullName: string;
    rollNumber: string;
    department: Department;
    semester: number;
    batchYear: string;
    phone: string;
  }) => Promise<void>;
  markAlertRead: (announcementId: string) => Promise<void>;
  markAlertUnread: (announcementId: string) => Promise<void>;
  toast: { message: string; tone: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [studentProfileLoading, setStudentProfileLoading] = useState(false);

  const [examSessions, setExamSessions] = useState<ExamSession[]>([]);
  const [examSessionsLoading, setExamSessionsLoading] = useState(true);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);

  const [myRegistrations, setMyRegistrations] = useState<ExamRegistration[]>([]);
  const [myRegistrationsLoading, setMyRegistrationsLoading] = useState(false);
  const [readAlertIds, setReadAlertIds] = useState<Set<string>>(new Set());

  const [activeView, setActiveView] = useState<AppView>('home');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginIntent, setLoginIntent] = useState<LoginIntent>('student');
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error' | 'info';
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // 1. Subscribe to Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminRecord(null);
        setStudentProfile(null);
        setMyRegistrations([]);
        setReadAlertIds(new Set());
        setAuthReady(true);
        return;
      }

      const verified = Boolean(nextUser.emailVerified);
      const isBootstrapped =
        verified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (isBootstrapped) {
        setIsAdmin(true);
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        if (adminSnap.exists()) {
          setAdminRecord(adminSnap.data() as AdminRecord);
          if (verified) setIsAdmin(true);
        } else {
          setAdminRecord(null);
          if (!isBootstrapped) setIsAdmin(false);
        }
      } catch (err) {
        console.warn('Admin lookup skipped or denied:', err);
        setAdminRecord(null);
        if (!isBootstrapped) setIsAdmin(false);
      }

      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 2. Live public Exam Sessions (bounded limit 50)
  useEffect(() => {
    const q = query(
      collection(db, 'examSessions'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: ExamSession[] = snapshot.docs.map((d) => ({
          ...(d.data() as ExamSession),
          id: d.id,
        }));
        setExamSessions(next);
        setExamSessionsLoading(false);
      },
      (error) => {
        setExamSessionsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'examSessions');
      }
    );
    return unsubscribe;
  }, []);

  // 3. Live public Announcements (bounded limit 50)
  useEffect(() => {
    const q = query(
      collection(db, 'announcements'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: Announcement[] = snapshot.docs.map((d) => ({
          ...(d.data() as Announcement),
          id: d.id,
        }));
        next.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          const aTime = a.createdAt?.toMillis() ?? 0;
          const bTime = b.createdAt?.toMillis() ?? 0;
          return bTime - aTime;
        });
        setAnnouncements(next);
        setAnnouncementsLoading(false);
      },
      (error) => {
        setAnnouncementsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'announcements');
      }
    );
    return unsubscribe;
  }, []);

  // 4. Authenticated student profile listener
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setStudentProfile(null);
      setStudentProfileLoading(false);
      return;
    }
    setStudentProfileLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, 'students', uid),
      (snap) => {
        setStudentProfile(snap.exists() ? (snap.data() as StudentProfile) : null);
        setStudentProfileLoading(false);
      },
      (error) => {
        setStudentProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, `students/${uid}`);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // 5. Authenticated student's own exam registrations (scoped by studentUid)
  useEffect(() => {
    if (!authReady || !uid) {
      setMyRegistrations([]);
      setMyRegistrationsLoading(false);
      return;
    }
    setMyRegistrationsLoading(true);
    const q = query(
      collection(db, 'registrations'),
      where('studentUid', '==', uid),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: ExamRegistration[] = snapshot.docs.map((d) => ({
          ...(d.data() as ExamRegistration),
          id: d.id,
        }));
        next.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setMyRegistrations(next);
        setMyRegistrationsLoading(false);
      },
      (error) => {
        setMyRegistrationsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'registrations');
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // 6. Authenticated student's read receipts
  useEffect(() => {
    if (!authReady || !uid) {
      setReadAlertIds(new Set());
      return;
    }
    const q = query(collection(db, 'students', uid, 'readAlerts'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setReadAlertIds(new Set(snapshot.docs.map((d) => d.id)));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `students/${uid}/readAlerts`);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const relevantAnnouncements = useMemo(() => {
    if (!studentProfile) return announcements;
    return announcements.filter(
      (a) =>
        (a.department === 'All Departments' || a.department === studentProfile.department) &&
        (a.semester === 'All' || a.semester === String(studentProfile.semester))
    );
  }, [announcements, studentProfile]);

  const unreadAlertCount = useMemo(() => {
    if (!user) return announcements.filter((a) => a.priority === 'high').length;
    return relevantAnnouncements.filter((a) => !readAlertIds.has(a.id)).length;
  }, [user, announcements, relevantAnnouncements, readAlertIds]);

  const urgentUnreadCount = useMemo(() => {
    if (!user) return announcements.filter((a) => a.priority === 'high').length;
    return relevantAnnouncements.filter(
      (a) => a.priority === 'high' && !readAlertIds.has(a.id)
    ).length;
  }, [user, announcements, relevantAnnouncements, readAlertIds]);

  const openLoginModal = useCallback((intent: LoginIntent = 'student') => {
    setAuthError(null);
    setLoginIntent(intent);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setAuthError(null);
    setLoginModalOpen(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(
    async (intent: LoginIntent) => {
      setAuthError(null);
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const signedInUser = result.user;

        if (!signedInUser.emailVerified) {
          setAuthError('Your Google account email must be verified to access this portal.');
          return;
        }

        const isBootstrapped =
          signedInUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        let hasAdminDoc = false;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', signedInUser.uid));
          hasAdminDoc = adminSnap.exists();
          if (hasAdminDoc) {
            setAdminRecord(adminSnap.data() as AdminRecord);
          }
        } catch {
          hasAdminDoc = false;
        }

        const userIsAdmin = isBootstrapped || hasAdminDoc;
        setIsAdmin(userIsAdmin);

        if (intent === 'admin' && !userIsAdmin) {
          setAuthError(
            `The account ${signedInUser.email ?? 'signed in'} is not registered as a College Administrator. Please sign in with an authorized admin account, or continue to the Student Portal.`
          );
          return;
        }

        setLoginModalOpen(false);
        if (intent === 'admin') {
          setActiveView('admin');
          showToast('Signed in to College Admin Console.', 'success');
        } else {
          setActiveView('student');
          showToast('Signed in to Student Portal.', 'success');
        }
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/popup-closed-by-user') {
          setAuthError('Sign-in window was closed before finishing.');
        } else if (code === 'auth/popup-blocked') {
          setAuthError('Your browser blocked the sign-in popup. Please allow popups and retry.');
        } else {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to sign in right now. Please retry.'
          );
        }
      }
    },
    [showToast]
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setActiveView('home');
    showToast('Signed out securely.', 'info');
  }, [showToast]);

  const saveStudentProfile = useCallback(
    async (input: {
      fullName: string;
      rollNumber: string;
      department: Department;
      semester: number;
      batchYear: string;
      phone: string;
    }) => {
      if (!user || !user.email) throw new Error('You must be signed in.');
      const path = `students/${user.uid}`;
      const payload = {
        fullName: cleanText(input.fullName, FIELD_LIMITS.name),
        rollNumber: cleanText(input.rollNumber, FIELD_LIMITS.rollNumber).toUpperCase(),
        department: input.department,
        semester: Number(input.semester),
        batchYear: cleanText(input.batchYear, FIELD_LIMITS.batchYear),
        phone: cleanText(input.phone, FIELD_LIMITS.phone),
        updatedAt: serverTimestamp(),
      };
      try {
        if (studentProfile) {
          await updateDoc(doc(db, 'students', user.uid), payload);
        } else {
          await setDoc(doc(db, 'students', user.uid), {
            uid: user.uid,
            email: user.email,
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
        showToast('Academic profile saved.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, studentProfile, showToast]
  );

  const markAlertRead = useCallback(
    async (announcementId: string) => {
      if (!user) return;
      const path = `students/${user.uid}/readAlerts/${announcementId}`;
      try {
        await setDoc(doc(db, 'students', user.uid, 'readAlerts', announcementId), {
          announcementId,
          readAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const markAlertUnread = useCallback(
    async (announcementId: string) => {
      if (!user) return;
      const path = `students/${user.uid}/readAlerts/${announcementId}`;
      try {
        await deleteDoc(doc(db, 'students', user.uid, 'readAlerts', announcementId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const value = useMemo<PortalContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      adminRecord,
      studentProfile,
      studentProfileLoading,
      examSessions,
      examSessionsLoading,
      announcements,
      announcementsLoading,
      myRegistrations,
      myRegistrationsLoading,
      readAlertIds,
      unreadAlertCount,
      urgentUnreadCount,
      activeView,
      setActiveView,
      loginModalOpen,
      loginIntent,
      openLoginModal,
      closeLoginModal,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOut,
      saveStudentProfile,
      markAlertRead,
      markAlertUnread,
      toast,
      showToast,
    }),
    [
      authReady,
      user,
      isAdmin,
      adminRecord,
      studentProfile,
      studentProfileLoading,
      examSessions,
      examSessionsLoading,
      announcements,
      announcementsLoading,
      myRegistrations,
      myRegistrationsLoading,
      readAlertIds,
      unreadAlertCount,
      urgentUnreadCount,
      activeView,
      loginModalOpen,
      loginIntent,
      openLoginModal,
      closeLoginModal,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOut,
      saveStudentProfile,
      markAlertRead,
      markAlertUnread,
      toast,
      showToast,
    ]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used inside PortalProvider');
  }
  return ctx;
}

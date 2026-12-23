import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

/**
 * Explicit admin-only sample seed action (9 documents total, <= 10 limit).
 * Never invoked automatically on mount or empty snapshots.
 */
export async function seedCollegeSampleData(
  adminUid: string,
  adminName: string
): Promise<{ sessionsAdded: number; announcementsAdded: number }> {
  const batch = writeBatch(db);

  const sessions = [
    {
      id: 'exam_winter_2026_cse_s5',
      title: 'B.Tech Semester V End-Term Examinations',
      academicTerm: 'Winter 2026',
      department: 'Computer Science',
      semester: 5,
      registrationOpenDate: '2026-12-15',
      registrationDeadline: '2027-01-12',
      examStartDate: '2027-01-25',
      examEndDate: '2027-02-08',
      examFee: 1850,
      status: 'open',
      subjects: [
        'CS501 · Design & Analysis of Algorithms',
        'CS502 · Database Management Systems',
        'CS503 · Operating Systems',
        'CS504 · Computer Networks',
        'CS505 · Theory of Computation',
        'CS506L · Systems Programming Lab',
      ],
      instructions:
        'Carry your printed hall ticket and college identity card to the examination hall 25 minutes before reporting time. Programmable calculators are prohibited.',
    },
    {
      id: 'exam_winter_2026_ece_s3',
      title: 'B.Tech Semester III Regular Examinations',
      academicTerm: 'Winter 2026',
      department: 'Electronics & Communication',
      semester: 3,
      registrationOpenDate: '2026-12-18',
      registrationDeadline: '2027-01-15',
      examStartDate: '2027-01-27',
      examEndDate: '2027-02-10',
      examFee: 1650,
      status: 'open',
      subjects: [
        'EC301 · Analog Electronic Circuits',
        'EC302 · Signals and Systems',
        'EC303 · Digital Logic Design',
        'EC304 · Engineering Mathematics III',
        'EC305 · Network Theory',
      ],
      instructions:
        'Verify your subject codes carefully before submitting. Practical viva schedules will be circulated separately by the ECE department office.',
    },
    {
      id: 'exam_winter_2026_all_s1',
      title: 'First Year Semester I Common Examinations',
      academicTerm: 'Winter 2026',
      department: 'All Departments',
      semester: 1,
      registrationOpenDate: '2026-12-20',
      registrationDeadline: '2027-01-18',
      examStartDate: '2027-02-01',
      examEndDate: '2027-02-14',
      examFee: 1400,
      status: 'open',
      subjects: [
        'BS101 · Engineering Mathematics I',
        'BS102 · Engineering Physics',
        'ES103 · Programming in C',
        'ES104 · Basic Electrical Engineering',
        'ES105 · Engineering Graphics',
      ],
      instructions:
        'Open to all first-year branches. Ensure fee receipt reference numbers match your bank or UPI transaction statement.',
    },
    {
      id: 'exam_spring_2027_me_s7',
      title: 'B.Tech Semester VII Final Year Project & Theory',
      academicTerm: 'Spring 2027',
      department: 'Mechanical Engineering',
      semester: 7,
      registrationOpenDate: '2027-02-10',
      registrationDeadline: '2027-03-01',
      examStartDate: '2027-03-18',
      examEndDate: '2027-03-31',
      examFee: 2100,
      status: 'upcoming',
      subjects: [
        'ME701 · Finite Element Analysis',
        'ME702 · Refrigeration & Air Conditioning',
        'ME703 · Robotics & Automation',
        'ME704 · Industrial Engineering',
        'ME705P · Major Project Phase I',
      ],
      instructions:
        'Registration opens on 10 February 2027. Students must obtain library and workshop clearance prior to hall ticket issuance.',
    },
  ];

  const announcements = [
    {
      id: 'notice_winter_2026_deadline',
      title: 'Winter 2026 Semester Exam Registration Deadline Extended to Jan 12',
      category: 'urgent',
      priority: 'high',
      department: 'All Departments',
      semester: 'All',
      summary:
        'Final window to submit exam registration forms without late fees closes at 5:00 PM on 12 January 2027.',
      body: 'The Office of the Controller of Examinations has extended the online semester examination registration deadline to 12 January 2027 (5:00 PM IST). Students across all departments must complete subject selection and enter their valid payment receipt reference before the cutoff. Registrations received after the deadline will require special administrative approval and a late processing fee.',
      pinned: true,
    },
    {
      id: 'notice_hall_ticket_policy',
      title: 'Mandatory Printed Hall Tickets & Identity Verification Rules',
      category: 'exam',
      priority: 'high',
      department: 'All Departments',
      semester: 'All',
      summary:
        'Digital screenshots will not be accepted at examination halls. Print your approved hall ticket directly from the Student Portal.',
      body: 'Once your semester exam registration is verified and approved by the college office, your official Hall Ticket Number will be unlocked inside your Student Portal. Please print a clean A4 copy and carry your original Einstein Engineering College ID card to every examination sitting.',
      pinned: true,
    },
    {
      id: 'notice_lab_schedule_cse',
      title: 'Practical & Viva-Voce Schedule Released for CSE Semesters III & V',
      category: 'academic',
      priority: 'normal',
      department: 'Computer Science',
      semester: '5',
      summary:
        'External practical examinations commence 18 January 2027 in Computing Block B, Labs 201–204.',
      body: 'Batch-wise allocations for Systems Programming, DBMS, and Networks laboratory examinations have been finalized by the Department of Computer Science. Students must report 15 minutes early with their signed laboratory journal and project files.',
      pinned: false,
    },
    {
      id: 'notice_republic_day_holiday',
      title: 'Campus Holiday Notice: Republic Day Observance & Library Hours',
      category: 'holiday',
      priority: 'normal',
      department: 'All Departments',
      semester: 'All',
      summary:
        'Administrative offices and classes remain closed on 26 January 2027; Main Reading Atrium opens from 2:00 PM.',
      body: 'In observance of Republic Day, flag hoisting will take place at the Main Quadrangle at 8:30 AM. Regular academic instruction and exam office operations are suspended for the day. The Central Library Reading Atrium will reopen from 2:00 PM to 8:00 PM for examination preparation.',
      pinned: false,
    },
    {
      id: 'notice_tech_symposium_2027',
      title: 'Annual Einstein Engineering Symposium — Call for Student Papers',
      category: 'event',
      priority: 'normal',
      department: 'All Departments',
      semester: 'All',
      summary:
        'Abstract submissions for robotics, embedded systems, and clean energy tracks are open through 20 February 2027.',
      body: 'Undergraduate teams across all engineering branches are invited to submit technical abstracts for the Annual Einstein Engineering Symposium. Selected papers will receive research travel grants and publication proceedings credit.',
      pinned: false,
    },
  ];

  for (const s of sessions) {
    batch.set(doc(db, 'examSessions', s.id), {
      ...s,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const a of announcements) {
    batch.set(doc(db, 'announcements', a.id), {
      ...a,
      publishedBy: adminUid,
      publishedByName: adminName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'examSessions / announcements');
  }

  return {
    sessionsAdded: sessions.length,
    announcementsAdded: announcements.length,
  };
}

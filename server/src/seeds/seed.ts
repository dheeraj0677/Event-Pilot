import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  AttendanceRecord,
  AuditLog,
  Category,
  Club,
  Evaluation,
  EvaluationCriterion,
  Event,
  Judge,
  JudgeAssignment,
  Notification,
  QRPass,
  Registration,
  Team,
  TeamMember,
  User,
  Volunteer,
  VolunteerAssignment,
  WaitlistEntry,
} from '../models';
import { encryptSecret, generateOpaqueToken, sha256 } from '../utils/crypto';
import { logger } from '../config/logger';

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Karthik', 'Divya', 'Rohan', 'Sneha', 'Vikram', 'Priya',
  'Siddharth', 'Meghana', 'Aditya', 'Harshitha', 'Pranav', 'Nandini', 'Kiran',
  'Kavya', 'Nikhil', 'Sravani', 'Sai', 'Rishika', 'Teja', 'Bhavana', 'Akash',
  'Keerthi', 'Varun', 'Shreya', 'Manoj', 'Deepika', 'Arjun', 'Lakshmi',
];
const LAST_NAMES = [
  'Reddy', 'Sharma', 'Nair', 'Patel', 'Rao', 'Gupta', 'Verma', 'Iyer',
  'Kulkarni', 'Choudhary', 'Desai', 'Menon', 'Joshi', 'Kumar', 'Naidu',
];
const DEPTS = ['CSE', 'CSE-AI&ML', 'CSE-Data Science', 'ECE', 'Mechanical', 'CSBS'];

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export async function seedDemoData(options: { reset?: boolean } = {}): Promise<void> {
  if (options.reset) {
    await Promise.all([
      AttendanceRecord.deleteMany({}),
      AuditLog.deleteMany({}),
      Category.deleteMany({}),
      Club.deleteMany({}),
      Evaluation.deleteMany({}),
      EvaluationCriterion.deleteMany({}),
      Event.deleteMany({}),
      Judge.deleteMany({}),
      JudgeAssignment.deleteMany({}),
      Notification.deleteMany({}),
      QRPass.deleteMany({}),
      Registration.deleteMany({}),
      Team.deleteMany({}),
      TeamMember.deleteMany({}),
      User.deleteMany({}),
      Volunteer.deleteMany({}),
      VolunteerAssignment.deleteMany({}),
      WaitlistEntry.deleteMany({}),
    ]);
  }

  const existingAdmin = await User.findOne({ email: 'admin@eventpilot.demo' });
  if (existingAdmin && !options.reset) {
    logger.info('Demo data already present — skipping seed.');
    return;
  }

  const [adminHash, orgHash, volHash, judgeHash, studentHash] = await Promise.all([
    bcrypt.hash('Admin@1234', 10),
    bcrypt.hash('Organizer@1234', 10),
    bcrypt.hash('Volunteer@1234', 10),
    bcrypt.hash('Judge@1234', 10),
    bcrypt.hash('Student@1234', 10),
  ]);

  // 1. Core privileged accounts
  const admin = await User.create({
    name: 'EventPilot Administrator',
    email: 'admin@eventpilot.demo',
    passwordHash: adminHash,
    role: 'admin',
    department: 'SCOPE Administration',
    phone: '9000000001',
    status: 'active',
    isDemoData: true,
  });

  const organizer1 = await User.create({
    name: 'Gopi Setty Lakshmi Dheeraj',
    email: 'organizer1@eventpilot.demo',
    passwordHash: orgHash,
    role: 'organizer',
    department: 'CSE Coding Club',
    rollNumber: '24BCE7156',
    phone: '9000000002',
    bio: 'Lead Coordinator — CodeVerse & HackSprint Operations',
    status: 'active',
    isDemoData: true,
  });

  const organizer2 = await User.create({
    name: 'Posina Susrusha',
    email: 'organizer2@eventpilot.demo',
    passwordHash: orgHash,
    role: 'organizer',
    department: 'VIT-AP Innovation Cell',
    rollNumber: '24BCE7249',
    phone: '9000000003',
    bio: 'Event Lead — Workshops, AI Summits & Product Design',
    status: 'active',
    isDemoData: true,
  });

  const vol1User = await User.create({
    name: 'Manepalli Naga Varshitha',
    email: 'volunteer1@eventpilot.demo',
    passwordHash: volHash,
    role: 'volunteer',
    department: 'CSE',
    rollNumber: '24BCE7849',
    phone: '9000000004',
    status: 'active',
    isDemoData: true,
  });

  const vol2User = await User.create({
    name: 'Raghavendra Prasad',
    email: 'volunteer2@eventpilot.demo',
    passwordHash: volHash,
    role: 'volunteer',
    department: 'ECE',
    rollNumber: '24BEC7108',
    phone: '9000000005',
    status: 'active',
    isDemoData: true,
  });

  const vol1 = await Volunteer.create({
    userId: vol1User._id,
    skills: ['QR Check-In', 'Crowd Coordination', 'Helpdesk'],
    availabilityNote: 'Available mornings & full-day weekend events',
    department: 'CSE',
    isActive: true,
    isDemoData: true,
  });

  const vol2 = await Volunteer.create({
    userId: vol2User._id,
    skills: ['Stage Logistics', 'QR Check-In', 'Registration Desk'],
    availabilityNote: 'Available afternoon & evening shifts',
    department: 'ECE',
    isActive: true,
    isDemoData: true,
  });

  const judge1User = await User.create({
    name: 'Prof. S. Karthikeyan',
    email: 'judge1@eventpilot.demo',
    passwordHash: judgeHash,
    role: 'judge',
    department: 'School of Computer Science',
    phone: '9000000006',
    status: 'active',
    isDemoData: true,
  });

  const judge2User = await User.create({
    name: 'Dr. Meera Subramanian',
    email: 'judge2@eventpilot.demo',
    passwordHash: judgeHash,
    role: 'judge',
    department: 'AI & Systems Lab',
    phone: '9000000007',
    status: 'active',
    isDemoData: true,
  });

  const judge1 = await Judge.create({
    userId: judge1User._id,
    expertise: ['Algorithms', 'Full-Stack Architecture', 'System Design'],
    affiliation: 'VIT-AP University',
    designation: 'Associate Professor',
    isActive: true,
    isDemoData: true,
  });

  const judge2 = await Judge.create({
    userId: judge2User._id,
    expertise: ['AI/ML', 'Product Innovation', 'UX & Presentation'],
    affiliation: 'VIT-AP University',
    designation: 'Professor & Research Lead',
    isActive: true,
    isDemoData: true,
  });

  // 2. 60 Students
  const studentDocs = Array.from({ length: 60 }, (_, idx) => {
    const first = FIRST_NAMES[idx % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(idx / 2) % LAST_NAMES.length];
    const num = idx + 1;
    return {
      name: `${first} ${last}`,
      email: `student${num}@eventpilot.demo`,
      passwordHash: studentHash,
      role: 'student' as const,
      department: DEPTS[idx % DEPTS.length],
      rollNumber: `24BCE${String(7300 + num).padStart(4, '0')}`,
      phone: `98765${String(10000 + num).slice(1)}`,
      status: 'active' as const,
      isDemoData: true,
    };
  });
  const students = await User.insertMany(studentDocs);

  // 3. Categories
  const [catContest, catHack, catWorkshop, catSummit, catDesign, catRobotics] = await Category.insertMany([
    { name: 'Coding Contest', slug: 'coding-contest', description: 'Competitive programming and algorithmic engineering challenges.', colorToken: 'navy', isActive: true, isDemoData: true },
    { name: 'Hackathon', slug: 'hackathon', description: 'Team-based rapid prototyping and software innovation sprints.', colorToken: 'burgundy', isActive: true, isDemoData: true },
    { name: 'Workshop', slug: 'workshop', description: 'Hands-on technical labs and developer bootcamps.', colorToken: 'teal', isActive: true, isDemoData: true },
    { name: 'Technical Summit', slug: 'technical-summit', description: 'Keynotes, paper demos, and interdisciplinary showcases.', colorToken: 'indigo', isActive: true, isDemoData: true },
    { name: 'Design & Product', slug: 'design-product', description: 'UI/UX design sprints, design systems, and product teardown events.', colorToken: 'amber', isActive: true, isDemoData: true },
    { name: 'Robotics & IoT', slug: 'robotics-iot', description: 'Hardware prototypes, autonomous bots, and embedded systems.', colorToken: 'slate', isActive: true, isDemoData: true },
  ]);

  // 4. Six Events covering EVERY lifecycle status (+ Club ownership & Custom Forms)
  const [clubGDG, clubCodeCraft, clubRobotics, clubShutter] = await Club.insertMany([
    {
      name: 'CodeCraft Club',
      slug: 'codecraft-club',
      tagline: 'Competitive coding, systems nights & engineering showcases.',
      description: 'VIT-AP’s student-run programming collective hosting CodeVerse, HackSprint, and weekly problem-solving labs.',
      categoryId: catContest._id,
      officialEmail: 'codecraft@vitap.demo',
      instagramHandle: 'codecraft_vitap',
      verified: true,
      status: 'active',
      followersCount: 142,
      adminUserIds: [organizer1._id],
      isDemoData: true,
    },
    {
      name: 'Google Developer Group VIT-AP',
      slug: 'gdg-vitap',
      tagline: 'Cloud, AI/ML study jams, and hands-on developer workshops.',
      description: 'Community-led chapter bringing cloud-native labs, TensorFlow/Gemini demos, and career sessions to campus.',
      categoryId: catWorkshop._id,
      officialEmail: 'gdg@vitap.demo',
      instagramHandle: 'gdg_vitap',
      verified: true,
      status: 'active',
      followersCount: 215,
      adminUserIds: [organizer2._id],
      isDemoData: true,
    },
    {
      name: 'Robotics & Makers Society',
      slug: 'robotics-makers',
      tagline: 'Autonomous bots, drones, and hardware prototyping.',
      description: 'Open makerspace club building competition rovers, embedded controllers, and IoT campus pilots.',
      categoryId: catRobotics._id,
      officialEmail: 'robotics@vitap.demo',
      instagramHandle: 'robotics_vitap',
      verified: true,
      status: 'active',
      followersCount: 89,
      adminUserIds: [organizer2._id],
      isDemoData: true,
    },
    {
      name: 'Shutter & Lens Club',
      slug: 'shutter-lens',
      tagline: 'Campus photography, design sprints, and visual storytelling.',
      description: 'Capturing university life and hosting UI/visual design bootcamps throughout the semester.',
      categoryId: catDesign._id,
      officialEmail: 'shutter@vitap.demo',
      instagramHandle: 'shutterlens_vitap',
      verified: true,
      status: 'active',
      followersCount: 118,
      adminUserIds: [organizer2._id],
      isDemoData: true,
    },
  ]);

  organizer1.role = 'club_admin';
  organizer1.clubId = clubCodeCraft._id;
  organizer1.authProvider = 'both';
  await organizer1.save();

  organizer2.role = 'club_admin';
  organizer2.clubId = clubGDG._id;
  organizer2.authProvider = 'both';
  await organizer2.save();

  const codeVerse = await Event.create({
    title: 'CodeVerse 2027',
    slug: 'codeverse-2027',
    description:
      'VIT-AP University’s flagship competitive engineering & rapid build showcase. Compete across algorithmic design, full-stack architecture, live pitch clarity, and engineering execution. Includes automated smart waitlist allocation, encrypted QR pass check-ins, and rubric-driven multi-judge evaluation.',
    categoryId: catContest._id,
    clubId: clubCodeCraft._id,
    organizerId: organizer1._id,
    registrationFormFields: [
      { id: 'track', type: 'select', label: 'Preferred Track', required: true, options: ['Algorithms', 'Full-Stack Build', 'Systems Design'], displayOrder: 0 },
      { id: 'github', type: 'text', label: 'GitHub Username', placeholder: 'e.g. dheeraj0677', required: true, options: [], displayOrder: 1 },
      { id: 'experience', type: 'radio', label: 'Experience Level', required: true, options: ['Beginner', 'Intermediate', 'Advanced'], displayOrder: 2 },
      { id: 'dietary', type: 'checkbox', label: 'Workshop Preferences', required: false, options: ['Needs Power Socket', 'Bringing Own Laptop', 'First Hackathon'], displayOrder: 3 },
      { id: 'agree_rules', type: 'boolean', label: 'I agree to the CodeVerse event rules', required: true, options: [], displayOrder: 4 },
    ],
    announcements: [
      { title: 'Check-In Desk Opens at 08:00 AM', body: 'Please keep your EventPilot QR pass ready on your phone along with your college ID card.', createdBy: organizer1._id, createdAt: daysFromNow(-1) },
      { title: 'Venue Confirmed: CB-G01 Auditorium', body: 'Power strips are arranged in rows A through F for full-stack participants.', createdBy: organizer1._id, createdAt: daysFromNow(-3) },
    ],
    eventDate: daysFromNow(18),
    startTime: '09:00',
    endTime: '17:30',
    venue: 'Central Block Auditorium (CB-G01)',
    regOpensAt: daysFromNow(-14),
    regClosesAt: daysFromNow(15),
    maxCapacity: 50,
    capacityUnit: 'PARTICIPANT',
    confirmedSeats: 49, // 50 confirmed minus 1 cancelled + 1 promoted = 49 confirmed, plus 1 active offered hold = 50/50!
    heldSeats: 1,
    participationType: 'individual',
    minTeamSize: 1,
    maxTeamSize: 1,
    eligibility: 'Open to all B.Tech / M.Tech / Dual Degree students at VIT-AP University.',
    rules:
      '1. Individual participation only.\n2. Bring a valid college ID and your personal EventPilot QR pass.\n3. Plagiarism results in immediate disqualification.\n4. Judge scores are finalized and audited with tie-breaking configured on Technical Execution.',
    evaluationType: 'ranked',
    informationalFee: 0,
    waitlistOfferHours: 24,
    waitlistPolicy: 'skip_to_fit',
    certificatesEnabled: true,
    resultsPublished: true,
    resultsPublishedAt: daysFromNow(-1),
    status: 'full',
    waitlistSeq: 7,
    isDemoData: true,
  });

  const hackSprint = await Event.create({
    title: 'HackSprint 2027',
    slug: 'hacksprint-2027',
    description:
      'A 24-hour team hackathon built around smart campus workflows, sustainability, and AI developer tools. Form a team of 2–4 students using invite codes, lock your submission, and pitch to industry mentors. Capacity is tracked by TEAM unit so teams are never split during waitlist promotion.',
    categoryId: catHack._id,
    clubId: clubCodeCraft._id,
    organizerId: organizer1._id,
    registrationFormFields: [
      { id: 'problem_theme', type: 'select', label: 'Problem Statement Theme', required: true, options: ['Smart Campus', 'Sustainability', 'DevTools & AI', 'FinTech'], displayOrder: 0 },
      { id: 'pitch_summary', type: 'textarea', label: 'Brief Idea Summary', placeholder: 'What problem will your team solve?', required: true, options: [], displayOrder: 1 },
      { id: 'laptops_count', type: 'number', label: 'Laptops Available in Team', required: true, options: [], displayOrder: 2 },
    ],
    eventDate: daysFromNow(32),
    startTime: '10:00',
    endTime: '22:00',
    venue: 'Academic Block 1 — Innovation Labs',
    regOpensAt: daysFromNow(-7),
    regClosesAt: daysFromNow(28),
    maxCapacity: 15,
    capacityUnit: 'TEAM',
    confirmedSeats: 3,
    heldSeats: 0,
    participationType: 'team',
    minTeamSize: 2,
    maxTeamSize: 4,
    eligibility: 'Teams of 2 to 4 VIT-AP students. Cross-branch teams encouraged.',
    rules:
      '1. Each student can belong to only one team.\n2. Invite codes lock once the team leader submits registration.\n3. All repositories must be created during the hackathon window.',
    evaluationType: 'ranked',
    informationalFee: 150,
    waitlistOfferHours: 12,
    waitlistPolicy: 'strict_fifo',
    certificatesEnabled: true,
    resultsPublished: false,
    status: 'registration_open',
    waitlistSeq: 0,
    isDemoData: true,
  });

  const aiSummit = await Event.create({
    title: 'AI Innovation Summit 2026',
    slug: 'ai-innovation-summit-2026',
    description:
      'Completed showcase highlighting applied machine learning, RAG systems, and edge inference student research prototypes across VIT-AP departments.',
    categoryId: catSummit._id,
    clubId: clubGDG._id,
    organizerId: organizer2._id,
    eventDate: daysFromNow(-20),
    startTime: '09:30',
    endTime: '16:00',
    venue: 'Mini Auditorium (AB2-104)',
    regOpensAt: daysFromNow(-45),
    regClosesAt: daysFromNow(-22),
    maxCapacity: 40,
    capacityUnit: 'PARTICIPANT',
    confirmedSeats: 12,
    heldSeats: 0,
    participationType: 'individual',
    eligibility: 'Open to all students and research scholars.',
    rules: 'Poster and live demo required.',
    evaluationType: 'ranked',
    informationalFee: 0,
    waitlistOfferHours: 24,
    certificatesEnabled: true,
    resultsPublished: true,
    resultsPublishedAt: daysFromNow(-18),
    status: 'completed',
    isDemoData: true,
  });

  await Event.create({
    title: 'Cloud Native Workshop',
    slug: 'cloud-native-workshop',
    description:
      'Hands-on containerization, CI/CD pipelines, and cloud observability workshop. Registration opens shortly for semester participants.',
    categoryId: catWorkshop._id,
    clubId: clubGDG._id,
    organizerId: organizer2._id,
    eventDate: daysFromNow(45),
    startTime: '14:00',
    endTime: '17:30',
    venue: 'CB-305 Systems Lab',
    regOpensAt: daysFromNow(5),
    regClosesAt: daysFromNow(42),
    maxCapacity: 60,
    capacityUnit: 'PARTICIPANT',
    confirmedSeats: 0,
    heldSeats: 0,
    participationType: 'individual',
    eligibility: 'Laptop mandatory. Basic Git familiarity recommended.',
    rules: 'Bring college ID and charger.',
    evaluationType: 'none',
    informationalFee: 0,
    status: 'published',
    isDemoData: true,
  });

  await Event.create({
    title: 'Robotics Expo Draft 2027',
    slug: 'robotics-expo-draft-2027',
    description:
      'Internal draft event for autonomous line-follower and drone navigation demonstrations. Visible only to the owning organizer and platform administrators.',
    categoryId: catRobotics._id,
    clubId: clubRobotics._id,
    organizerId: organizer2._id,
    eventDate: daysFromNow(60),
    startTime: '10:00',
    endTime: '17:00',
    venue: 'Open Air Theatre',
    regOpensAt: daysFromNow(15),
    regClosesAt: daysFromNow(55),
    maxCapacity: 30,
    capacityUnit: 'PARTICIPANT',
    participationType: 'individual',
    eligibility: 'Safety briefing mandatory.',
    rules: 'Draft rules pending club approval.',
    evaluationType: 'rubric',
    informationalFee: 200,
    status: 'draft',
    isDemoData: true,
  });

  await Event.create({
    title: 'Design Systems Bootcamp',
    slug: 'design-systems-bootcamp',
    description:
      'Weekend Figma-to-React component architecture bootcamp. Cancelled due to auditorium maintenance and rescheduled for the following semester.',
    categoryId: catDesign._id,
    clubId: clubShutter._id,
    organizerId: organizer2._id,
    eventDate: daysFromNow(12),
    startTime: '10:00',
    endTime: '15:00',
    venue: 'Design Studio (AB1-212)',
    regOpensAt: daysFromNow(-10),
    regClosesAt: daysFromNow(10),
    maxCapacity: 35,
    capacityUnit: 'PARTICIPANT',
    participationType: 'individual',
    status: 'cancelled',
    statusReason: 'Auditorium maintenance overlap; rescheduled for Fall semester.',
    isDemoData: true,
  });

  // 5. CodeVerse 2027 Evaluation Criteria (Creativity 30, Technical Execution 40, Presentation 20, Teamwork 10)
  const [cCreativity, cTech, cPres, cTeam] = await EvaluationCriterion.insertMany([
    { eventId: codeVerse._id, name: 'Creativity', description: 'Originality and problem-solving approach.', maxMarks: 30, weight: 1, displayOrder: 0, isDemoData: true },
    { eventId: codeVerse._id, name: 'Technical Execution', description: 'Architecture quality, correctness, and robustness.', maxMarks: 40, weight: 1, displayOrder: 1, isDemoData: true },
    { eventId: codeVerse._id, name: 'Presentation', description: 'Clarity of live demo and Q&A defense.', maxMarks: 20, weight: 1, displayOrder: 2, isDemoData: true },
    { eventId: codeVerse._id, name: 'Teamwork', description: 'Collaboration, documentation, and peer review readiness.', maxMarks: 10, weight: 1, displayOrder: 3, isDemoData: true },
  ]);
  codeVerse.tieBreakerCriterionIds = [cTech._id, cCreativity._id];
  await codeVerse.save();

  // 6. CodeVerse 2027 Registrations:
  // Students 0..47 => confirmed (48) [first 14 checked in!]
  // Student 48     => cancelled (original #49)
  // Student 49     => originally waitlisted #1 -> PROMOTED & ACCEPTED -> confirmed (49th active!)
  // Student 50     => waitlisted #2 -> ACTIVE OFFER (holds the 50th seat for 24h!)
  // Students 51..55 => waitlisted #3..#7 (waiting)
  const cvRegs: Array<InstanceType<typeof Registration>> = [];
  const baseCreated = daysFromNow(-12).getTime();

  for (let i = 0; i < 48; i++) {
    const createdAt = new Date(baseCreated + i * 3600 * 1000 * 2);
    const isCheckedIn = i < 14;
    const reg = await Registration.create({
      registrationCode: `CV27-${String(i + 1).padStart(4, '0')}`,
      eventId: codeVerse._id,
      participantId: students[i]._id,
      participationType: 'individual',
      seatCount: 1,
      status: isCheckedIn ? 'attended' : 'confirmed',
      confirmedAt: createdAt,
      certificateCode: `CERT-CV27-${String(i + 1).padStart(4, '0')}`,
      isDemoData: true,
      createdAt,
      updatedAt: createdAt,
    });
    cvRegs.push(reg);

    const rawToken = generateOpaqueToken('ep1');
    const pass = await QRPass.create({
      eventId: codeVerse._id,
      registrationId: reg._id,
      participantId: students[i]._id,
      tokenHash: sha256(rawToken),
      tokenCiphertext: encryptSecret(rawToken),
      issuedAt: createdAt,
      isActive: true,
      isDemoData: true,
    });

    if (isCheckedIn) {
      await AttendanceRecord.create({
        eventId: codeVerse._id,
        registrationId: reg._id,
        qrPassId: pass._id,
        checkedInBy: i % 2 === 0 ? vol1User._id : vol2User._id,
        method: i === 13 ? 'manual_search' : 'qr_scan',
        checkedInAt: new Date(Date.now() - (14 - i) * 1800 * 1000),
        status: 'present',
        note: i === 13 ? 'Battery dead; verified college ID at Desk A.' : '',
        isDemoData: true,
      });
    }
  }

  // Student 48: Cancelled registration (freed seat triggering waitlist promotion!)
  const cancelledReg = await Registration.create({
    registrationCode: 'CV27-0049',
    eventId: codeVerse._id,
    participantId: students[48]._id,
    participationType: 'individual',
    seatCount: 1,
    status: 'cancelled',
    confirmedAt: daysFromNow(-8),
    cancelledAt: daysFromNow(-3),
    cancelReason: 'Schedule conflict with lab examination.',
    isDemoData: true,
    createdAt: daysFromNow(-8),
  });
  const cancelledToken = generateOpaqueToken('ep1');
  await QRPass.create({
    eventId: codeVerse._id,
    registrationId: cancelledReg._id,
    participantId: students[48]._id,
    tokenHash: sha256(cancelledToken),
    tokenCiphertext: encryptSecret(cancelledToken),
    issuedAt: daysFromNow(-8),
    revokedAt: daysFromNow(-3),
    revokeReason: 'Registration cancelled',
    isActive: false,
    isDemoData: true,
  });

  // Student 49: Waitlisted #1 -> Offered -> Accepted -> Confirmed!
  const promotedReg = await Registration.create({
    registrationCode: 'CV27-0050',
    eventId: codeVerse._id,
    participantId: students[49]._id,
    participationType: 'individual',
    seatCount: 1,
    status: 'confirmed',
    confirmedAt: daysFromNow(-2),
    certificateCode: 'CERT-CV27-0050',
    isDemoData: true,
    createdAt: daysFromNow(-7),
  });
  const promotedToken = generateOpaqueToken('ep1');
  await QRPass.create({
    eventId: codeVerse._id,
    registrationId: promotedReg._id,
    participantId: students[49]._id,
    tokenHash: sha256(promotedToken),
    tokenCiphertext: encryptSecret(promotedToken),
    issuedAt: daysFromNow(-2),
    isActive: true,
    isDemoData: true,
  });
  await WaitlistEntry.create({
    eventId: codeVerse._id,
    registrationId: promotedReg._id,
    participantId: students[49]._id,
    position: 1,
    seatCount: 1,
    status: 'accepted',
    offerSentAt: daysFromNow(-3),
    offerExpiresAt: daysFromNow(-2),
    respondedAt: daysFromNow(-2),
    history: [
      { action: 'waitlisted', actorId: students[49]._id, note: 'Joined waitlist at #1.', timestamp: daysFromNow(-7) },
      { action: 'offered', note: 'Seat freed by cancellation CV27-0049; offered for 24h.', timestamp: daysFromNow(-3) },
      { action: 'accepted', actorId: students[49]._id, note: 'Accepted offer and received QR pass.', timestamp: daysFromNow(-2) },
    ],
    isDemoData: true,
  });

  // Student 50: Waitlisted #2 -> ACTIVE OFFER holding seat #50 right now!
  const offeredReg = await Registration.create({
    registrationCode: 'CV27-0051',
    eventId: codeVerse._id,
    participantId: students[50]._id,
    participationType: 'individual',
    seatCount: 1,
    status: 'waitlisted',
    isDemoData: true,
    createdAt: daysFromNow(-6),
  });
  await WaitlistEntry.create({
    eventId: codeVerse._id,
    registrationId: offeredReg._id,
    participantId: students[50]._id,
    position: 2,
    seatCount: 1,
    status: 'offered',
    offerSentAt: hoursFromNow(-2),
    offerExpiresAt: hoursFromNow(22),
    history: [
      { action: 'waitlisted', actorId: students[50]._id, note: 'Joined waitlist at #2.', timestamp: daysFromNow(-6) },
      { action: 'offered', note: 'Seat offered automatically from waitlist; 24h window active.', timestamp: hoursFromNow(-2) },
    ],
    isDemoData: true,
  });

  // Students 51..55: Waitlisted #3..#7 (waiting)
  for (let w = 0; w < 5; w++) {
    const student = students[51 + w];
    const wReg = await Registration.create({
      registrationCode: `CV27-00${52 + w}`,
      eventId: codeVerse._id,
      participantId: student._id,
      participationType: 'individual',
      seatCount: 1,
      status: 'waitlisted',
      isDemoData: true,
      createdAt: daysFromNow(-5 + w * 0.5),
    });
    await WaitlistEntry.create({
      eventId: codeVerse._id,
      registrationId: wReg._id,
      participantId: student._id,
      position: 3 + w,
      seatCount: 1,
      status: 'waiting',
      history: [{ action: 'waitlisted', actorId: student._id, note: `Added to waitlist at #${3 + w}.`, timestamp: daysFromNow(-5 + w * 0.5) }],
      isDemoData: true,
    });
  }

  // 7. Volunteers & Judges for CodeVerse 2027
  await VolunteerAssignment.insertMany([
    {
      eventId: codeVerse._id,
      volunteerId: vol1._id,
      userId: vol1User._id,
      assignedBy: organizer1._id,
      roleTitle: 'Lead QR Check-In Desk A',
      dutyStation: 'CB Auditorium North Entrance',
      shiftStart: '08:00',
      shiftEnd: '13:00',
      canScanQR: true,
      taskStatus: 'in_progress',
      notes: 'Primary scanner desk for B.Tech students.',
      isDemoData: true,
    },
    {
      eventId: codeVerse._id,
      volunteerId: vol2._id,
      userId: vol2User._id,
      assignedBy: organizer1._id,
      roleTitle: 'QR Desk B & Stage Runner',
      dutyStation: 'CB Auditorium South Gate',
      shiftStart: '08:30',
      shiftEnd: '15:30',
      canScanQR: true,
      taskStatus: 'assigned',
      notes: 'Handles overflow check-ins and microphone handoffs.',
      isDemoData: true,
    },
    {
      eventId: hackSprint._id,
      volunteerId: vol1._id,
      userId: vol1User._id,
      assignedBy: organizer1._id,
      roleTitle: 'Team Check-In Coordinator',
      dutyStation: 'AB1 Innovation Lobby',
      shiftStart: '09:00',
      shiftEnd: '14:00',
      canScanQR: true,
      taskStatus: 'assigned',
      notes: 'Verify team passes and distribute kits.',
      isDemoData: true,
    },
  ]);

  const [ja1, ja2] = await JudgeAssignment.insertMany([
    {
      eventId: codeVerse._id,
      judgeId: judge1._id,
      userId: judge1User._id,
      assignedBy: organizer1._id,
      assignedRegistrationIds: [],
      status: 'active',
      notes: 'Evaluates all checked-in finalists.',
      isDemoData: true,
    },
    {
      eventId: codeVerse._id,
      judgeId: judge2._id,
      userId: judge2User._id,
      assignedBy: organizer1._id,
      assignedRegistrationIds: [],
      status: 'active',
      notes: 'Co-evaluating CodeVerse 2027 finalists.',
      isDemoData: true,
    },
  ]);

  // 8. Sample CodeVerse 2027 Evaluations (includes a real tie resolved via Technical Execution!)
  const sampleScores: Array<{
    idx: number;
    j1: [number, number, number, number];
    j2: [number, number, number, number];
    feedback: string;
  }> = [
    { idx: 0, j1: [27, 38, 18, 9], j2: [26, 37, 19, 9], feedback: 'Outstanding architecture and crisp demo.' }, // avg 91.5
    { idx: 1, j1: [28, 34, 18, 8], j2: [27, 33, 19, 9], feedback: 'Creative UX and compelling pitch.' }, // avg 88.0 (Tech 33.5)
    { idx: 2, j1: [25, 37, 17, 9], j2: [26, 36, 17, 9], feedback: 'Tied total at 88.0 — wins tie-breaker on Technical Execution (36.5 vs 33.5)!' }, // avg 88.0 (Tech 36.5!)
    { idx: 3, j1: [24, 34, 16, 8], j2: [25, 33, 17, 8], feedback: 'Solid implementation with clear documentation.' }, // avg 82.5
    { idx: 4, j1: [22, 31, 16, 8], j2: [23, 30, 15, 8], feedback: 'Good concept; polish edge-case handling.' }, // avg 76.5
    { idx: 5, j1: [21, 29, 14, 7], j2: [20, 30, 15, 8], feedback: 'Promising MVP with steady teamwork.' }, // avg 72.0
    { idx: 6, j1: [23, 28, 15, 7], j2: [22, 27, 14, 7], feedback: 'Clear problem framing and working flow.' }, // avg 71.5
    { idx: 7, j1: [19, 25, 13, 7], j2: [20, 26, 13, 6], feedback: 'Functional baseline; expand testing coverage.' }, // avg 64.5
  ];

  const critIds = [cCreativity._id, cTech._id, cPres._id, cTeam._id];
  for (const s of sampleScores) {
    const reg = cvRegs[s.idx];
    for (const [judgeAssign, judgeUser, vals] of [
      [ja1, judge1User, s.j1] as const,
      [ja2, judge2User, s.j2] as const,
    ]) {
      const scores = vals.map((v, k) => ({ criterionId: critIds[k], score: v, comment: '' }));
      const total = vals.reduce((a, b) => a + b, 0);
      await Evaluation.create({
        eventId: codeVerse._id,
        judgeAssignmentId: judgeAssign._id,
        judgeUserId: judgeUser._id,
        registrationId: reg._id,
        scores,
        totalScore: total,
        maxPossibleScore: 100,
        overallFeedback: s.feedback,
        status: 'submitted',
        submittedAt: daysFromNow(-1),
        history: [
          {
            version: 1,
            action: 'submitted',
            actorId: judgeUser._id,
            totalScore: total,
            scoresSnapshot: scores,
            at: daysFromNow(-1),
          },
        ],
        isDemoData: true,
      });
    }
  }

  // 9. HackSprint 2027 Teams + Criteria (team event showcase)
  await EvaluationCriterion.insertMany([
    { eventId: hackSprint._id, name: 'Innovation', description: 'Originality of the campus solution.', maxMarks: 30, weight: 1, displayOrder: 0, isDemoData: true },
    { eventId: hackSprint._id, name: 'Technical Depth', description: 'Working prototype complexity.', maxMarks: 40, weight: 1, displayOrder: 1, isDemoData: true },
    { eventId: hackSprint._id, name: 'Feasibility', description: 'Deployability and user readiness.', maxMarks: 30, weight: 1, displayOrder: 2, isDemoData: true },
  ]);

  const teamConfigs = [
    { name: 'Binary Pilots', code: 'PILOT001', memberIdxs: [0, 1, 2], status: 'registered' as const },
    { name: 'CampusForge', code: 'FORGE002', memberIdxs: [3, 4], status: 'registered' as const },
    { name: 'Quantum Pulse', code: 'PULSE003', memberIdxs: [5, 6, 7], status: 'registered' as const },
    { name: 'Open Joiners', code: 'HACK2027', memberIdxs: [56], status: 'forming' as const },
  ];

  for (let t = 0; t < teamConfigs.length; t++) {
    const tc = teamConfigs[t];
    const team = await Team.create({
      eventId: hackSprint._id,
      name: tc.name,
      inviteCode: tc.code,
      leaderId: students[tc.memberIdxs[0]]._id,
      maxSize: 4,
      isLocked: tc.status === 'registered',
      status: tc.status,
      isDemoData: true,
    });
    await TeamMember.insertMany(
      tc.memberIdxs.map((si, pos) => ({
        eventId: hackSprint._id,
        teamId: team._id,
        userId: students[si]._id,
        memberRole: pos === 0 ? 'leader' : 'member',
        status: 'active',
        isDemoData: true,
      }))
    );
    if (tc.status === 'registered') {
      const reg = await Registration.create({
        registrationCode: `HS27-000${t + 1}`,
        eventId: hackSprint._id,
        participantId: students[tc.memberIdxs[0]]._id,
        teamId: team._id,
        participationType: 'team',
        seatCount: 1,
        status: 'confirmed',
        confirmedAt: daysFromNow(-4),
        isDemoData: true,
      });
      const raw = generateOpaqueToken('ep1');
      await QRPass.create({
        eventId: hackSprint._id,
        registrationId: reg._id,
        participantId: students[tc.memberIdxs[0]]._id,
        tokenHash: sha256(raw),
        tokenCiphertext: encryptSecret(raw),
        issuedAt: daysFromNow(-4),
        isActive: true,
        isDemoData: true,
      });
    }
  }

  // Assign judge1 to HackSprint as well
  await JudgeAssignment.create({
    eventId: hackSprint._id,
    judgeId: judge1._id,
    userId: judge1User._id,
    assignedBy: organizer1._id,
    assignedRegistrationIds: [],
    status: 'assigned',
    notes: 'HackSprint finals mentor and judge.',
    isDemoData: true,
  });

  // 10. AI Innovation Summit 2026 (completed + results published)
  const [aiC1, aiC2] = await EvaluationCriterion.insertMany([
    { eventId: aiSummit._id, name: 'Research Rigor', maxMarks: 50, weight: 1, displayOrder: 0, isDemoData: true },
    { eventId: aiSummit._id, name: 'Impact & Demo', maxMarks: 50, weight: 1, displayOrder: 1, isDemoData: true },
  ]);
  const aiJudgeAssign = await JudgeAssignment.create({
    eventId: aiSummit._id,
    judgeId: judge2._id,
    userId: judge2User._id,
    assignedBy: organizer2._id,
    status: 'completed',
    isDemoData: true,
  });
  for (let i = 0; i < 12; i++) {
    const reg = await Registration.create({
      registrationCode: `AI26-${String(i + 1).padStart(4, '0')}`,
      eventId: aiSummit._id,
      participantId: students[i + 10]._id,
      participationType: 'individual',
      seatCount: 1,
      status: i < 10 ? 'attended' : 'absent',
      confirmedAt: daysFromNow(-30),
      certificateCode: i < 10 ? `CERT-AI26-${String(i + 1).padStart(4, '0')}` : null,
      isDemoData: true,
      createdAt: daysFromNow(-30 + i * 0.5),
    });
    if (i < 10) {
      await AttendanceRecord.create({
        eventId: aiSummit._id,
        registrationId: reg._id,
        checkedInBy: vol2User._id,
        method: 'qr_scan',
        checkedInAt: daysFromNow(-20),
        status: 'present',
        isDemoData: true,
      });
    }
    if (i < 5) {
      const s1 = 46 - i * 3;
      const s2 = 44 - i * 2;
      await Evaluation.create({
        eventId: aiSummit._id,
        judgeAssignmentId: aiJudgeAssign._id,
        judgeUserId: judge2User._id,
        registrationId: reg._id,
        scores: [
          { criterionId: aiC1._id, score: s1, comment: '' },
          { criterionId: aiC2._id, score: s2, comment: '' },
        ],
        totalScore: s1 + s2,
        maxPossibleScore: 100,
        overallFeedback: 'Strong applied research contribution.',
        status: 'submitted',
        submittedAt: daysFromNow(-19),
        history: [{ version: 1, action: 'submitted', actorId: judge2User._id, totalScore: s1 + s2, scoresSnapshot: [], at: daysFromNow(-19) }],
        isDemoData: true,
      });
    }
  }

  // 11. Notifications & Audit Logs
  await Notification.insertMany([
    { userId: students[0]._id, eventId: codeVerse._id, type: 'reg_confirmed', title: 'Confirmed: CodeVerse 2027', message: 'Your registration CV27-0001 is confirmed. Download your QR pass before check-in.', actionUrl: '/student/qr-passes', isRead: false, isDemoData: true },
    { userId: students[0]._id, eventId: codeVerse._id, type: 'attendance_marked', title: 'Checked In: CodeVerse 2027', message: 'Your QR pass was verified by Manepalli Naga Varshitha.', actionUrl: '/student/registrations', isRead: false, isDemoData: true },
    { userId: students[0]._id, eventId: codeVerse._id, type: 'results_published', title: 'Results Published: CodeVerse 2027', message: 'The CodeVerse 2027 leaderboard is now live! View your certificate.', actionUrl: '/events/codeverse-2027/leaderboard', isRead: true, readAt: daysFromNow(-1), isDemoData: true },
    { userId: students[49]._id, eventId: codeVerse._id, type: 'waitlist_offered', title: 'Waitlist Promoted: CodeVerse 2027', message: 'You were promoted from #1 on the waitlist and confirmed!', actionUrl: '/student/qr-passes', isRead: true, isDemoData: true },
    { userId: students[50]._id, eventId: codeVerse._id, type: 'waitlist_offered', title: 'Action Required: Seat Offered for CodeVerse 2027', message: 'A seat opened up! Accept your waitlist offer before the 24-hour window expires.', actionUrl: '/student/registrations', isRead: false, isDemoData: true },
    { userId: vol1User._id, eventId: codeVerse._id, type: 'volunteer_assigned', title: 'Duty Assigned: CodeVerse 2027', message: 'You are Lead QR Check-In Desk A at CB Auditorium North Entrance.', actionUrl: '/volunteer/duties', isRead: false, isDemoData: true },
    { userId: judge1User._id, eventId: codeVerse._id, type: 'judge_assigned', title: 'Judge Assignment: CodeVerse 2027', message: 'Evaluate assigned CodeVerse 2027 participants using the 100-point rubric.', actionUrl: '/judge/events', isRead: false, isDemoData: true },
    { userId: organizer1._id, eventId: codeVerse._id, type: 'event_updated', title: 'CodeVerse 2027 Reached Capacity', message: 'All 50 seats are allocated (49 confirmed, 1 active waitlist offer).', actionUrl: '/organizer/events', isRead: false, isDemoData: true },
  ]);

  await AuditLog.insertMany([
    { actorId: admin._id, actorRole: 'admin', action: 'category.created', entityType: 'Category', entityId: String(catContest._id), metadata: { name: 'Coding Contest' }, isDemoData: true, createdAt: daysFromNow(-25) },
    { actorId: organizer1._id, actorRole: 'organizer', action: 'event.created', entityType: 'Event', entityId: String(codeVerse._id), eventId: codeVerse._id, metadata: { title: 'CodeVerse 2027', maxCapacity: 50 }, isDemoData: true, createdAt: daysFromNow(-15) },
    { actorId: students[48]._id, actorRole: 'student', action: 'registration.cancelled', entityType: 'Registration', entityId: String(cancelledReg._id), eventId: codeVerse._id, metadata: { reason: 'Schedule conflict with lab examination.' }, isDemoData: true, createdAt: daysFromNow(-3) },
    { actorId: students[49]._id, actorRole: 'student', action: 'waitlist.offer_accepted', entityType: 'WaitlistEntry', eventId: codeVerse._id, metadata: { registrationCode: 'CV27-0050' }, isDemoData: true, createdAt: daysFromNow(-2) },
    { actorId: vol1User._id, actorRole: 'volunteer', action: 'attendance.qr_checked_in', entityType: 'AttendanceRecord', eventId: codeVerse._id, metadata: { registrationCode: 'CV27-0001' }, isDemoData: true, createdAt: hoursFromNow(-6) },
    { actorId: organizer1._id, actorRole: 'organizer', action: 'results.published', entityType: 'Event', entityId: String(codeVerse._id), eventId: codeVerse._id, metadata: { tieBreaker: 'Technical Execution' }, isDemoData: true, createdAt: daysFromNow(-1) },
  ]);

  logger.info(
    {
      users: 1 + 2 + 2 + 2 + students.length,
      events: 6,
      codeVerseConfirmed: 49,
      codeVerseHeldOffer: 1,
      codeVerseWaiting: 5,
      codeVerseCheckedIn: 14,
      teams: 4,
    },
    'Seeded EventPilot demo dataset successfully.'
  );
}

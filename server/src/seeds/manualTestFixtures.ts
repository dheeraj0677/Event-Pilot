import bcrypt from 'bcryptjs';
import { Category, Club, Event, User } from '../models';
import { logger } from '../config/logger';

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

const MANUAL_CLUBS = [
  {
    name: 'Newspaper Club',
    slug: 'newspaper-club',
    tagline: 'Campus journalism, editorial stories & photography features.',
    description: 'The official student press covering VIT-AP campus life, interviews, cultural festivals, and creative writing workshops.',
    officialEmail: 'newspaper@vitap.demo',
    adminName: 'Newspaper Club Admin',
    instagramHandle: 'vitap_newspaper',
    categorySlug: 'design-product',
    event: {
      title: 'Campus Journalism & Feature Writing Bootcamp',
      slug: 'campus-journalism-bootcamp',
      description: 'Hands-on session on investigative reporting, interview storytelling, headline craft, and digital magazine layouts.',
      venue: 'AB2 Seminar Hall 204',
      daysAhead: 2,
      startTime: '14:00',
      endTime: '17:00',
      maxCapacity: 3, // Small cap so you can easily test waitlist promotion manually!
      fields: [
        { id: 'beat', type: 'select' as const, label: 'Preferred Beat', required: true, options: ['Campus News', 'Tech & Innovation', 'Culture & Arts', 'Photography'], displayOrder: 0 },
        { id: 'portfolio', type: 'text' as const, label: 'Writing Sample or LinkedIn URL', placeholder: 'Optional link', required: false, options: [], displayOrder: 1 },
        { id: 'agree', type: 'boolean' as const, label: 'I will attend the full 3-hour session', required: true, options: [], displayOrder: 2 },
      ],
    },
  },
  {
    name: 'Chaitra Telugu Association',
    slug: 'chaitra-telugu-association',
    tagline: 'Celebrating Telugu literature, cinema, music & cultural heritage.',
    description: 'A vibrant cultural community bringing Telugu poetry, short-film nights, traditional celebrations, and literary competitions to VIT-AP.',
    officialEmail: 'chaitra@vitap.demo',
    adminName: 'Chaitra Association Admin',
    instagramHandle: 'chaitra_vitap',
    categorySlug: 'technical-summit',
    event: {
      title: 'Chaitra Sahitya & Short Film Evening',
      slug: 'chaitra-sahitya-evening',
      description: 'An evening of Telugu storytelling, live acoustic performances, short-film screenings, and audience awards.',
      venue: 'Central Block Amphitheatre',
      daysAhead: 4,
      startTime: '17:00',
      endTime: '20:30',
      maxCapacity: 80,
      fields: [
        { id: 'role', type: 'radio' as const, label: 'Joining As', required: true, options: ['Audience Member', 'Performer', 'Short Film Team'], displayOrder: 0 },
        { id: 'phone_alt', type: 'phone' as const, label: 'WhatsApp Contact Number', placeholder: '10-digit number', required: true, options: [], displayOrder: 1 },
        { id: 'note', type: 'textarea' as const, label: 'Song / Poem / Film Title (if performing)', placeholder: 'Leave blank if attending as audience', required: false, options: [], displayOrder: 2 },
      ],
    },
  },
  {
    name: 'IETE VIT-AP Chapter',
    slug: 'iete-vitap',
    tagline: 'Electronics, embedded systems, RF design & signal processing labs.',
    description: 'Institution of Electronics and Telecommunication Engineers student chapter organizing PCB design sprints, IoT labs, and technical talks.',
    officialEmail: 'iete@vitap.demo',
    adminName: 'IETE Chapter Admin',
    instagramHandle: 'iete_vitap',
    categorySlug: 'robotics-iot',
    event: {
      title: 'ESP32 & Smart Sensor PCB Sprint',
      slug: 'esp32-pcb-sprint',
      description: 'Build, wire, and flash live IoT sensor nodes with MQTT dashboards. Hardware kits provided for registered participants.',
      venue: 'AB1 Electronics Lab 302',
      daysAhead: 6,
      startTime: '10:00',
      endTime: '16:00',
      maxCapacity: 40,
      fields: [
        { id: 'branch', type: 'select' as const, label: 'Department', required: true, options: ['ECE', 'CSE', 'CSE-AI&ML', 'Mechanical', 'Other'], displayOrder: 0 },
        { id: 'kit', type: 'checkbox' as const, label: 'Equipment You Have', required: false, options: ['Laptop', 'ESP32 Board', 'Breadboard & Jumper Wires'], displayOrder: 1 },
        { id: 'level', type: 'radio' as const, label: 'Embedded Experience', required: true, options: ['Beginner', 'Intermediate', 'Advanced'], displayOrder: 2 },
      ],
    },
  },
  {
    name: 'Null Chapter',
    slug: 'null-chapter',
    tagline: 'Open security community for CTFs, ethical hacking & AppSec.',
    description: 'VIT-AP’s cybersecurity collective running hands-on web exploitation labs, capture-the-flag contests, and red/blue team briefings.',
    officialEmail: 'nullchapter@vitap.demo',
    adminName: 'Null Chapter Admin',
    instagramHandle: 'null_vitap',
    categorySlug: 'coding-contest',
    event: {
      title: 'Null CTF: Web & Crypto Challenge',
      slug: 'null-ctf-web-crypto',
      description: 'Fast-paced jeopardy-style Capture The Flag covering OWASP Top 10, forensics, reverse engineering, and applied cryptography.',
      venue: 'CB-308 Cyber Lab',
      daysAhead: 0, // Today! So you can test the "Happening Today" filter immediately
      startTime: '15:00',
      endTime: '19:00',
      maxCapacity: 60,
      fields: [
        { id: 'handle', type: 'text' as const, label: 'CTF Handle / Alias', placeholder: 'e.g. cyber_falcon', required: true, options: [], displayOrder: 0 },
        { id: 'tracks', type: 'checkbox' as const, label: 'Focus Categories', required: true, options: ['Web Exploitation', 'Cryptography', 'Forensics', 'Reverse Engineering'], displayOrder: 1 },
        { id: 'ethics', type: 'boolean' as const, label: 'I agree to attack only designated CTF targets', required: true, options: [], displayOrder: 2 },
      ],
    },
  },
  {
    name: 'CSI Chapter',
    slug: 'csi-chapter',
    tagline: 'Computer Society of India — software engineering, cloud & hackathons.',
    description: 'Driving technical excellence through coding marathons, system design sessions, cloud workshops, and placement prep talks.',
    officialEmail: 'csi@vitap.demo',
    adminName: 'CSI Chapter Admin',
    instagramHandle: 'csi_vitap',
    categorySlug: 'hackathon',
    event: {
      title: 'CSI System Design & Full-Stack Jam',
      slug: 'csi-fullstack-jam',
      description: 'Collaborative architecture challenge where participants design scalable campus apps and present live prototypes.',
      venue: 'CB-G02 Innovation Hall',
      daysAhead: 10,
      startTime: '09:30',
      endTime: '16:30',
      maxCapacity: 50,
      fields: [
        { id: 'stack', type: 'select' as const, label: 'Primary Tech Stack', required: true, options: ['MERN / Node.js', 'Next.js / TypeScript', 'Python / FastAPI', 'Java / Spring Boot'], displayOrder: 0 },
        { id: 'github', type: 'text' as const, label: 'GitHub Username', placeholder: 'e.g. dheeraj0677', required: true, options: [], displayOrder: 1 },
        { id: 'member', type: 'radio' as const, label: 'CSI Member?', required: true, options: ['Yes', 'No'], displayOrder: 2 },
      ],
    },
  },
];

const MANUAL_STUDENTS = [
  { name: 'Dheeraj', email: 'dheeraj@vitap.demo', rollNumber: '24BCE7156', department: 'CSE', phone: '9100000101' },
  { name: 'Susrusha', email: 'susrusha@vitap.demo', rollNumber: '24BCE7249', department: 'CSE-AI&ML', phone: '9100000102' },
  { name: 'Viswanath', email: 'viswanath@vitap.demo', rollNumber: '24BCE7312', department: 'ECE', phone: '9100000103' },
  { name: 'Varshitha', email: 'varshitha@vitap.demo', rollNumber: '24BCE7849', department: 'CSE-Data Science', phone: '9100000104' },
];

export async function seedManualTestFixtures(): Promise<void> {
  const [clubHash, studentHash] = await Promise.all([
    bcrypt.hash('Club@1234', 10),
    bcrypt.hash('Student@1234', 10),
  ]);

  const categories = await Category.find({});
  const fallbackCat = categories[0] || (await Category.create({
    name: 'General Event',
    slug: 'general-event',
    description: 'Campus-wide events and student activities.',
    colorToken: 'navy',
    isActive: true,
    isDemoData: true,
  }));
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  // 1. Seed 5 requested clubs + dedicated club_admin accounts + 1 sample event each
  for (const cfg of MANUAL_CLUBS) {
    const category = catBySlug.get(cfg.categorySlug) || fallbackCat;

    let club = await Club.findOne({ slug: cfg.slug });
    if (!club) {
      club = await Club.create({
        name: cfg.name,
        slug: cfg.slug,
        tagline: cfg.tagline,
        description: cfg.description,
        categoryId: category._id,
        officialEmail: cfg.officialEmail,
        instagramHandle: cfg.instagramHandle,
        verified: true,
        status: 'active',
        followersCount: 0,
        adminUserIds: [],
        isDemoData: true,
      });
    }

    let adminUser = await User.findOne({ email: cfg.officialEmail });
    if (!adminUser) {
      adminUser = await User.create({
        name: cfg.adminName,
        email: cfg.officialEmail,
        passwordHash: clubHash,
        role: 'club_admin',
        clubId: club._id,
        authProvider: 'both',
        department: cfg.name,
        status: 'active',
        isDemoData: true,
      });
    } else if (adminUser.role !== 'club_admin' || !adminUser.clubId) {
      adminUser.role = 'club_admin';
      adminUser.clubId = club._id;
      adminUser.authProvider = 'both';
      await adminUser.save();
    }

    if (!club.adminUserIds.some((id) => String(id) === String(adminUser._id))) {
      club.adminUserIds.push(adminUser._id);
      await club.save();
    }

    const existingEvent = await Event.findOne({ slug: cfg.event.slug });
    if (!existingEvent) {
      await Event.create({
        title: cfg.event.title,
        slug: cfg.event.slug,
        description: cfg.event.description,
        categoryId: category._id,
        clubId: club._id,
        organizerId: adminUser._id,
        registrationFormFields: cfg.event.fields,
        announcements: [
          {
            title: 'Registration Open — Check Your QR Pass',
            body: `Welcome to ${cfg.name}! Please bring your EventPilot QR pass and student ID to ${cfg.event.venue}.`,
            createdBy: adminUser._id,
            createdAt: new Date(),
          },
        ],
        eventDate: daysFromNow(cfg.event.daysAhead),
        startTime: cfg.event.startTime,
        endTime: cfg.event.endTime,
        venue: cfg.event.venue,
        regOpensAt: daysFromNow(-2),
        regClosesAt: daysFromNow(Math.max(1, cfg.event.daysAhead)),
        maxCapacity: cfg.event.maxCapacity,
        capacityUnit: 'PARTICIPANT',
        confirmedSeats: 0,
        heldSeats: 0,
        participationType: 'individual',
        minTeamSize: 1,
        maxTeamSize: 1,
        eligibility: 'Open to all VIT-AP University students.',
        rules: 'Bring a valid college ID and your personal EventPilot QR pass.',
        evaluationType: 'none',
        informationalFee: 0,
        waitlistOfferHours: 24,
        waitlistPolicy: 'skip_to_fit',
        certificatesEnabled: true,
        resultsPublished: false,
        status: 'registration_open',
        waitlistSeq: 0,
        isDemoData: true,
      });
    }
  }

  // 2. Seed 4 requested student accounts
  for (const s of MANUAL_STUDENTS) {
    const existing = await User.findOne({ email: s.email });
    if (!existing) {
      await User.create({
        name: s.name,
        email: s.email,
        passwordHash: studentHash,
        role: 'student',
        authProvider: 'both',
        department: s.department,
        rollNumber: s.rollNumber,
        phone: s.phone,
        status: 'active',
        isDemoData: true,
      });
    }
  }

  logger.info(
    { clubs: MANUAL_CLUBS.length, students: MANUAL_STUDENTS.length },
    'Seeded manual test clubs & student fixtures successfully.'
  );
}

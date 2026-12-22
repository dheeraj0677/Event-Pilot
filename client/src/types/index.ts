export type UserRole = 'admin' | 'club_admin' | 'organizer' | 'student' | 'judge' | 'volunteer';
export type UserStatus = 'active' | 'suspended' | 'deactivated';

export interface Club {
  _id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  categoryId?: Category | string | null;
  logoEndpoint?: string | null;
  logoUrl?: string;
  officialEmail: string;
  instagramHandle?: string;
  websiteUrl?: string;
  verified: boolean;
  status: 'active' | 'pending' | 'suspended';
  followersCount: number;
  totalEvents?: number;
  upcomingEvents?: number;
  isDemoData?: boolean;
}

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'boolean';

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helperText?: string;
  required: boolean;
  options: string[];
  displayOrder: number;
}

export interface FormResponseItem {
  fieldId: string;
  label: string;
  type: string;
  value: string | number | boolean | string[];
}

export interface EventAnnouncement {
  _id?: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  clubId?: string | null;
  authProvider?: 'local' | 'google' | 'both';
  savedEventIds?: string[];
  followedClubIds?: string[];
  department?: string;
  rollNumber?: string;
  phone?: string;
  bio?: string;
  status: UserStatus;
  lastLoginAt?: string;
  isDemoData?: boolean;
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  colorToken: 'navy' | 'burgundy' | 'teal' | 'amber' | 'slate' | 'indigo';
  isActive: boolean;
  isDemoData?: boolean;
}

export type EventStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'full'
  | 'completed'
  | 'cancelled';

export interface EventItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: Category | string;
  clubId?: Club | string | null;
  organizerId: Pick<User, '_id' | 'name' | 'email' | 'department'> | string;
  registrationFormFields?: FormField[];
  announcements?: EventAnnouncement[];
  posterFileId?: string | null;
  posterUrl?: string;
  posterEndpoint?: string | null;
  eventDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  regOpensAt: string;
  regClosesAt: string;
  maxCapacity: number;
  capacityUnit: 'PARTICIPANT' | 'TEAM';
  confirmedSeats: number;
  heldSeats: number;
  reservedSeats: number;
  availableSeats: number;
  participationType: 'individual' | 'team';
  minTeamSize: number;
  maxTeamSize: number;
  eligibility: string;
  rules: string;
  evaluationType: 'none' | 'rubric' | 'ranked';
  informationalFee: number;
  waitlistOfferHours: number;
  waitlistPolicy: 'skip_to_fit' | 'strict_fifo';
  tieBreakerCriterionIds?: string[];
  certificatesEnabled: boolean;
  resultsPublished: boolean;
  resultsPublishedAt?: string | null;
  status: EventStatus;
  statusReason?: string;
  criteriaCount?: number;
  waitlistedCount?: number;
  isDemoData?: boolean;
  createdAt?: string;
}

export interface WaitlistEntry {
  _id: string;
  eventId: string;
  registrationId: Registration | string;
  participantId: Pick<User, '_id' | 'name' | 'email' | 'rollNumber' | 'department'> | string;
  teamId?: { _id: string; name: string; inviteCode?: string } | null;
  position: number;
  queueRank?: number | null;
  seatCount: number;
  status: 'waiting' | 'offered' | 'accepted' | 'declined' | 'expired' | 'cancelled' | 'bypassed';
  offerSentAt?: string | null;
  offerExpiresAt?: string | null;
  respondedAt?: string | null;
  history: Array<{ action: string; actorId?: string; note: string; timestamp: string }>;
  isDemoData?: boolean;
}

export interface Registration {
  _id: string;
  registrationCode: string;
  eventId: EventItem | string;
  participantId: Pick<User, '_id' | 'name' | 'email' | 'rollNumber' | 'department' | 'phone'> | string;
  teamId?: { _id: string; name: string; inviteCode?: string; status?: string } | null;
  participationType: 'individual' | 'team';
  seatCount: number;
  status: 'pending' | 'confirmed' | 'waitlisted' | 'cancelled' | 'attended' | 'absent';
  formResponses?: FormResponseItem[];
  confirmedAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string;
  certificateCode?: string | null;
  waitlistEntry?: WaitlistEntry | null;
  isDemoData?: boolean;
  createdAt: string;
}

export interface TeamMember {
  _id: string;
  userId: Pick<User, '_id' | 'name' | 'email' | 'rollNumber' | 'department'>;
  memberRole: 'leader' | 'member';
  status: 'active' | 'left' | 'removed';
  joinedAt: string;
}

export interface Team {
  _id: string;
  eventId: Partial<EventItem> & { _id: string; title: string; slug: string };
  name: string;
  inviteCode: string;
  leaderId: Pick<User, '_id' | 'name' | 'email' | 'rollNumber'>;
  maxSize: number;
  isLocked: boolean;
  status: 'forming' | 'registered' | 'disbanded';
  members?: TeamMember[];
}

export interface QRPassItem {
  _id: string;
  isActive: boolean;
  issuedAt: string;
  revokedAt?: string | null;
  revokeReason?: string;
  qrToken: string | null;
  qrImageDataUrl: string | null;
  event: Partial<EventItem> & { _id: string; title: string; slug: string };
  registration: {
    _id: string;
    registrationCode: string;
    status: string;
    participationType: string;
    seatCount: number;
    teamId?: { name: string } | null;
  };
  isDemoData?: boolean;
}

export interface AttendanceRecord {
  _id: string;
  eventId: string;
  registrationId: Registration;
  checkedInBy: Pick<User, '_id' | 'name' | 'email' | 'role'>;
  method: 'qr_scan' | 'manual_search' | 'admin_correction';
  checkedInAt: string;
  status: 'present' | 'revoked' | 'corrected';
  note?: string;
  corrections: Array<{ reason: string; previousStatus: string; newStatus: string; at: string }>;
}

export interface VolunteerAssignment {
  _id: string;
  eventId: Partial<EventItem> & { _id: string; title: string; slug?: string };
  userId: Pick<User, '_id' | 'name' | 'email' | 'department' | 'phone'>;
  roleTitle: string;
  dutyStation: string;
  shiftStart: string;
  shiftEnd: string;
  canScanQR: boolean;
  taskStatus: 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
}

export interface JudgeAssignment {
  _id: string;
  eventId: Partial<EventItem> & { _id: string; title: string; slug?: string; resultsPublished?: boolean };
  userId: Pick<User, '_id' | 'name' | 'email' | 'department'>;
  judgeId?: { expertise?: string[]; affiliation?: string; designation?: string };
  assignedRegistrationIds: string[];
  status: 'assigned' | 'active' | 'completed';
  submittedCount?: number;
  draftCount?: number;
  submittedEvaluationsCount?: number;
  notes?: string;
}

export interface EvaluationCriterion {
  _id?: string;
  name: string;
  description?: string;
  maxMarks: number;
  weight?: number;
  displayOrder?: number;
}

export interface Evaluation {
  _id: string;
  eventId: string | { _id: string; title: string; slug: string; eventDate: string };
  judgeUserId: string | Pick<User, '_id' | 'name' | 'email'>;
  registrationId: string | Registration;
  scores: Array<{ criterionId: string; score: number; comment?: string }>;
  totalScore: number;
  maxPossibleScore: number;
  overallFeedback: string;
  status: 'draft' | 'submitted' | 'reopened';
  submittedAt?: string | null;
  history: Array<{ version: number; action: string; reason?: string; totalScore: number; at: string }>;
}

export interface LeaderboardEntry {
  rank: number;
  isTied: boolean;
  resolvedByTieBreaker: boolean;
  tieBreakerNote: string;
  registrationId: string;
  registrationCode: string;
  participationType: string;
  displayName: string;
  rollNumber?: string;
  teamName?: string;
  judgesCount: number;
  averageTotal: number;
  maxPossibleScore: number;
  criterionAverages: Array<{ criterionId: string; name: string; maxMarks: number; avgScore: number }>;
}

export interface LeaderboardResponse {
  event: {
    _id: string;
    title: string;
    slug: string;
    resultsPublished: boolean;
    resultsPublishedAt?: string | null;
    tieBreakerCriterionIds: string[];
    isDemoData?: boolean;
  };
  criteria: EvaluationCriterion[];
  maxPossibleScore: number;
  hasUnresolvedTies: boolean;
  unresolvedTieCount: number;
  entries: LeaderboardEntry[];
}

export interface NotificationItem {
  _id: string;
  eventId?: { _id: string; title: string; slug: string } | null;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  _id: string;
  actorId?: { _id: string; name: string; email: string; role: string } | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  eventId?: { _id: string; title: string } | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

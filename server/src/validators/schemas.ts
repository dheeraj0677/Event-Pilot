import { z } from 'zod';

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid ID format');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
  department: z.string().trim().max(100).optional(),
  rollNumber: z.string().trim().max(30).optional(),
  phone: z.string().trim().max(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(100).optional(),
  rollNumber: z.string().trim().max(30).optional(),
  phone: z.string().trim().max(20).optional(),
  bio: z.string().trim().max(500).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .max(100)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional(),
  colorToken: z.enum(['navy', 'burgundy', 'teal', 'amber', 'slate', 'indigo']).optional(),
  isActive: z.boolean().optional(),
});

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(100),
  role: z.enum(['admin', 'organizer', 'student', 'judge', 'volunteer']),
  department: z.string().trim().max(100).optional(),
  rollNumber: z.string().trim().max(30).optional(),
  phone: z.string().trim().max(20).optional(),
  expertise: z.array(z.string().trim().max(60)).optional(),
  skills: z.array(z.string().trim().max(60)).optional(),
  affiliation: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(100).optional(),
});

export const userStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'deactivated']),
  reason: z.string().trim().max(300).optional(),
});

export const userRoleSchema = z.object({
  role: z.enum(['admin', 'organizer', 'student', 'judge', 'volunteer']),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(5000),
  categoryId: objectId,
  posterUrl: z
    .string()
    .trim()
    .max(600)
    .refine((v) => v === '' || v.startsWith('https://') || v.startsWith('http://'), 'Poster URL must be http(s)')
    .optional(),
  eventDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid event date'),
  startTime: z.string().trim().min(3).max(10),
  endTime: z.string().trim().min(3).max(10),
  venue: z.string().trim().min(2).max(180),
  regOpensAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid opening date'),
  regClosesAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid closing date'),
  maxCapacity: z.coerce.number().int().min(1).max(5000),
  capacityUnit: z.enum(['PARTICIPANT', 'TEAM']).optional(),
  participationType: z.enum(['individual', 'team']),
  minTeamSize: z.coerce.number().int().min(1).max(20).optional(),
  maxTeamSize: z.coerce.number().int().min(1).max(20).optional(),
  eligibility: z.string().trim().max(1000).optional(),
  rules: z.string().trim().max(4000).optional(),
  evaluationType: z.enum(['none', 'rubric', 'ranked']).optional(),
  informationalFee: z.coerce.number().min(0).max(100000).optional(),
  waitlistOfferHours: z.coerce.number().int().min(1).max(168).optional(),
  waitlistPolicy: z.enum(['skip_to_fit', 'strict_fifo']).optional(),
  certificatesEnabled: z.boolean().optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const eventStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'registration_open', 'full', 'completed', 'cancelled']),
  reason: z.string().trim().max(500).optional(),
});

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const joinTeamSchema = z.object({
  inviteCode: z.string().trim().min(4).max(16),
});

export const registerEventSchema = z.object({
  teamId: objectId.optional(),
  notes: z.string().trim().max(400).optional(),
  formResponses: z.record(z.unknown()).optional(),
});

export const reasonSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a brief reason (min 3 characters)').max(400),
});

export const optionalReasonSchema = z.object({
  reason: z.string().trim().max(400).optional(),
});

export const qrScanSchema = z.object({
  eventId: objectId,
  token: z.string().trim().min(10).max(200),
});

export const manualCheckInSchema = z.object({
  registrationId: objectId,
  note: z.string().trim().max(400).optional(),
});

export const attendanceCorrectionSchema = z.object({
  status: z.enum(['present', 'revoked', 'corrected']),
  reason: z.string().trim().min(3).max(500),
});

export const assignVolunteerSchema = z.object({
  userId: objectId,
  roleTitle: z.string().trim().min(2).max(100),
  dutyStation: z.string().trim().max(120).optional(),
  shiftStart: z.string().trim().max(20).optional(),
  shiftEnd: z.string().trim().max(20).optional(),
  canScanQR: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateVolunteerAssignmentSchema = z.object({
  roleTitle: z.string().trim().min(2).max(100).optional(),
  dutyStation: z.string().trim().max(120).optional(),
  shiftStart: z.string().trim().max(20).optional(),
  shiftEnd: z.string().trim().max(20).optional(),
  canScanQR: z.boolean().optional(),
  taskStatus: z.enum(['assigned', 'in_progress', 'completed', 'cancelled']).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const assignJudgeSchema = z.object({
  userId: objectId,
  assignedRegistrationIds: z.array(objectId).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateJudgeAssignmentSchema = z.object({
  assignedRegistrationIds: z.array(objectId).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['assigned', 'active', 'completed']).optional(),
});

export const criteriaSchema = z.object({
  criteria: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        description: z.string().trim().max(300).optional(),
        maxMarks: z.coerce.number().min(1).max(1000),
        weight: z.coerce.number().min(0.1).max(10).optional(),
        displayOrder: z.coerce.number().int().min(0).optional(),
      })
    )
    .min(1, 'At least one evaluation criterion is required')
    .max(20),
  tieBreakerCriterionNames: z.array(z.string().trim()).optional(),
});

export const tieBreakerSchema = z.object({
  tieBreakerCriterionIds: z.array(objectId),
});

export const evaluationScoreSchema = z.object({
  scores: z.array(
    z.object({
      criterionId: objectId,
      score: z.coerce.number().min(0),
      comment: z.string().trim().max(400).optional(),
    })
  ),
  overallFeedback: z.string().trim().max(1500).optional(),
  submit: z.boolean().default(false),
});

export const publishResultsSchema = z.object({
  acknowledgeJointRanks: z.boolean().default(false),
});

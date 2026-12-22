import mongoose, { Document, Schema } from 'mongoose';

export type EventStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'full'
  | 'completed'
  | 'cancelled';
export type ParticipationType = 'individual' | 'team';
export type CapacityUnit = 'PARTICIPANT' | 'TEAM';
export type EvaluationType = 'none' | 'rubric' | 'ranked';
export type WaitlistPolicy = 'skip_to_fit' | 'strict_fifo';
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

export interface IFormField {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helperText?: string;
  required: boolean;
  options: string[];
  displayOrder: number;
}

export interface IEventAnnouncement {
  _id?: mongoose.Types.ObjectId;
  title: string;
  body: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

export interface IEvent extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  categoryId: mongoose.Types.ObjectId;
  clubId?: mongoose.Types.ObjectId | null;
  organizerId: mongoose.Types.ObjectId;
  posterFileId?: mongoose.Types.ObjectId | null;
  posterUrl?: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  venue: string;
  regOpensAt: Date;
  regClosesAt: Date;
  maxCapacity: number;
  capacityUnit: CapacityUnit;
  confirmedSeats: number;
  heldSeats: number;
  participationType: ParticipationType;
  minTeamSize: number;
  maxTeamSize: number;
  eligibility: string;
  rules: string;
  evaluationType: EvaluationType;
  informationalFee: number;
  waitlistOfferHours: number;
  waitlistPolicy: WaitlistPolicy;
  tieBreakerCriterionIds: mongoose.Types.ObjectId[];
  registrationFormFields: IFormField[];
  announcements: IEventAnnouncement[];
  certificatesEnabled: boolean;
  resultsPublished: boolean;
  resultsPublishedAt?: Date | null;
  status: EventStatus;
  statusReason?: string;
  waitlistSeq: number;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const formFieldSchema = new Schema<IFormField>(
  {
    id: { type: String, required: true, trim: true, maxlength: 60 },
    type: {
      type: String,
      enum: ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'boolean'],
      required: true,
    },
    label: { type: String, required: true, trim: true, maxlength: 140 },
    placeholder: { type: String, trim: true, maxlength: 160, default: '' },
    helperText: { type: String, trim: true, maxlength: 240, default: '' },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const announcementSchema = new Schema<IEventAnnouncement>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 1500 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    clubId: { type: Schema.Types.ObjectId, ref: 'Club', default: null },
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    posterFileId: { type: Schema.Types.ObjectId, default: null },
    posterUrl: { type: String, trim: true, maxlength: 600, default: '' },
    eventDate: { type: Date, required: true },
    startTime: { type: String, required: true, trim: true, maxlength: 10 },
    endTime: { type: String, required: true, trim: true, maxlength: 10 },
    venue: { type: String, required: true, trim: true, maxlength: 180 },
    regOpensAt: { type: Date, required: true },
    regClosesAt: { type: Date, required: true },
    maxCapacity: { type: Number, required: true, min: 1, max: 5000 },
    capacityUnit: {
      type: String,
      enum: ['PARTICIPANT', 'TEAM'],
      default: 'PARTICIPANT',
      required: true,
    },
    confirmedSeats: { type: Number, default: 0, min: 0 },
    heldSeats: { type: Number, default: 0, min: 0 },
    participationType: {
      type: String,
      enum: ['individual', 'team'],
      default: 'individual',
      required: true,
    },
    minTeamSize: { type: Number, default: 1, min: 1, max: 20 },
    maxTeamSize: { type: Number, default: 1, min: 1, max: 20 },
    eligibility: { type: String, trim: true, maxlength: 1000, default: 'Open to all VIT-AP students.' },
    rules: { type: String, trim: true, maxlength: 4000, default: '' },
    evaluationType: {
      type: String,
      enum: ['none', 'rubric', 'ranked'],
      default: 'ranked',
    },
    informationalFee: { type: Number, default: 0, min: 0, max: 100000 },
    waitlistOfferHours: { type: Number, default: 24, min: 1, max: 168 },
    waitlistPolicy: {
      type: String,
      enum: ['skip_to_fit', 'strict_fifo'],
      default: 'skip_to_fit',
    },
    tieBreakerCriterionIds: [{ type: Schema.Types.ObjectId, ref: 'EvaluationCriterion' }],
    registrationFormFields: { type: [formFieldSchema], default: [] },
    announcements: { type: [announcementSchema], default: [] },
    certificatesEnabled: { type: Boolean, default: true },
    resultsPublished: { type: Boolean, default: false },
    resultsPublishedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['draft', 'published', 'registration_open', 'full', 'completed', 'cancelled'],
      default: 'draft',
      required: true,
    },
    statusReason: { type: String, trim: true, maxlength: 500, default: '' },
    waitlistSeq: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

eventSchema.index({ status: 1, eventDate: 1 });
eventSchema.index({ clubId: 1, status: 1 });
eventSchema.index({ organizerId: 1, status: 1 });
eventSchema.index({ categoryId: 1, status: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

export const Event = mongoose.model<IEvent>('Event', eventSchema);

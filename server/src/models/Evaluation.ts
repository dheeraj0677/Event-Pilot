import mongoose, { Document, Schema } from 'mongoose';

export type EvaluationStatus = 'draft' | 'submitted' | 'reopened';

export interface ICriterionScore {
  criterionId: mongoose.Types.ObjectId;
  score: number;
  comment?: string;
}

export interface IEvaluationHistoryItem {
  version: number;
  action: 'saved_draft' | 'submitted' | 'reopened';
  actorId: mongoose.Types.ObjectId;
  reason?: string;
  totalScore: number;
  scoresSnapshot: ICriterionScore[];
  at: Date;
}

export interface IEvaluation extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  judgeAssignmentId: mongoose.Types.ObjectId;
  judgeUserId: mongoose.Types.ObjectId;
  registrationId: mongoose.Types.ObjectId;
  scores: ICriterionScore[];
  totalScore: number;
  maxPossibleScore: number;
  overallFeedback: string;
  status: EvaluationStatus;
  submittedAt?: Date | null;
  history: IEvaluationHistoryItem[];
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const criterionScoreSchema = new Schema<ICriterionScore>(
  {
    criterionId: { type: Schema.Types.ObjectId, ref: 'EvaluationCriterion', required: true },
    score: { type: Number, required: true, min: 0 },
    comment: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { _id: false }
);

const historyItemSchema = new Schema<IEvaluationHistoryItem>(
  {
    version: { type: Number, required: true },
    action: { type: String, enum: ['saved_draft', 'submitted', 'reopened'], required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, default: '' },
    totalScore: { type: Number, required: true },
    scoresSnapshot: { type: [criterionScoreSchema], default: [] },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const evaluationSchema = new Schema<IEvaluation>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    judgeAssignmentId: { type: Schema.Types.ObjectId, ref: 'JudgeAssignment', required: true },
    judgeUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true },
    scores: { type: [criterionScoreSchema], default: [] },
    totalScore: { type: Number, required: true, default: 0, min: 0 },
    maxPossibleScore: { type: Number, required: true, min: 0 },
    overallFeedback: { type: String, trim: true, maxlength: 1500, default: '' },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'reopened'],
      default: 'draft',
      required: true,
    },
    submittedAt: { type: Date, default: null },
    history: { type: [historyItemSchema], default: [] },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

evaluationSchema.index({ eventId: 1, judgeUserId: 1, registrationId: 1 }, { unique: true });
evaluationSchema.index({ eventId: 1, status: 1 });
evaluationSchema.index({ registrationId: 1, status: 1 });

export const Evaluation = mongoose.model<IEvaluation>('Evaluation', evaluationSchema);

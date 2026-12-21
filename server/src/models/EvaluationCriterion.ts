import mongoose, { Document, Schema } from 'mongoose';

export interface IEvaluationCriterion extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  maxMarks: number;
  weight: number;
  displayOrder: number;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const evaluationCriterionSchema = new Schema<IEvaluationCriterion>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    maxMarks: { type: Number, required: true, min: 1, max: 1000 },
    weight: { type: Number, default: 1, min: 0.1, max: 10 },
    displayOrder: { type: Number, default: 0 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

evaluationCriterionSchema.index({ eventId: 1, name: 1 }, { unique: true });
evaluationCriterionSchema.index({ eventId: 1, displayOrder: 1 });

export const EvaluationCriterion = mongoose.model<IEvaluationCriterion>(
  'EvaluationCriterion',
  evaluationCriterionSchema
);

import { Schema, model, models, Document, Types } from 'mongoose';
import { OrderStatus } from '@menticx/shared';

export interface OrderDocument extends Document {
  tenant_id: Types.ObjectId;
  studentId: Types.ObjectId;
  courseId?: Types.ObjectId;
  batchId?: Types.ObjectId;
  amount: number;
  currency: string;
  platformFee: number;
  teacherEarnings: number;
  stripePaymentIntentId: string;
  stripeChargeId?: string;
  stripeTransferId?: string;
  status: OrderStatus;
  failureReason?: string;
  refundedAt?: Date;
  metadata: Record<string, string>;
}

const OrderSchema = new Schema<OrderDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: false,
      index: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: 'Batch',
      required: false,
      index: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'inr', lowercase: true },
    platformFee: { type: Number, required: true },
    teacherEarnings: { type: Number, required: true },
    stripePaymentIntentId: { type: String, required: true, unique: true },
    stripeChargeId: String,
    stripeTransferId: String,
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDING,
    },
    failureReason: String,
    refundedAt: Date,
    metadata: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

OrderSchema.index({ tenant_id: 1, status: 1 });
OrderSchema.index({ tenant_id: 1, studentId: 1, courseId: 1 });
OrderSchema.index({ stripePaymentIntentId: 1 }, { unique: true });

export const Order = models.Order || model<OrderDocument>('Order', OrderSchema);

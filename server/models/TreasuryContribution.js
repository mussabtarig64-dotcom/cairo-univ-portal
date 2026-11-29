const mongoose = require('mongoose');

const treasuryContributionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
      index: true,
    },
    studentName: {
      type: String,
      default: 'طالب',
      trim: true,
    },
    weekLabel: {
      type: String,
      required: true,
      trim: true,
      // e.g. "2026-W48" (ISO week key) or human label like "الأسبوع 1 - نوفمبر 2026"
    },
    amount: {
      type: Number,
      default: 20,
      min: [1, 'يجب أن تكون قيمة المساهمة موجبة'],
    },
    paymentMethod: {
      type: String,
      enum: ['فودافون كاش', 'إنستا باي', 'بنكك', 'نقدي'],
      required: true,
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

// Compound index for per-student, per-week lookups
treasuryContributionSchema.index({ student: 1, weekLabel: 1 });
treasuryContributionSchema.index({ weekLabel: 1, status: 1 });

module.exports = mongoose.model('TreasuryContribution', treasuryContributionSchema);

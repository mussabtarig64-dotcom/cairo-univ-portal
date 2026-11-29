const mongoose = require('mongoose');

const treasuryExpenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['مرض', 'وفاة', 'ظروف طارئة', 'مناسبات', 'أخرى'],
      default: 'أخرى',
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'يجب أن يكون المبلغ المنصرف موجباً'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    spentAt: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

module.exports = mongoose.model('TreasuryExpense', treasuryExpenseSchema);

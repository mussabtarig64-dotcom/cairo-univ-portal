const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema(
  {
    number: { type: String, default: '', trim: true },
    holderName: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const treasurySettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    vodafoneCash: {
      type: accountSchema,
      default: () => ({ number: '01091152952', holderName: 'باسم ثابت' }),
    },
    instapay: {
      type: accountSchema,
      default: () => ({ number: '01141110684', holderName: 'باسم زكريا' }),
    },
    bankak: {
      type: accountSchema,
      default: () => ({ number: '3686347', holderName: 'باسم زكريا آدم' }),
    },
    whatsapp: {
      type: accountSchema,
      default: () => ({ number: '01141110684', holderName: 'واتساب إرسال الإشعار' }),
    },
    weeklyAmount: {
      type: Number,
      default: 20,
      min: [1, 'يجب أن تكون قيمة المساهمة الأسبوعية موجبة'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.models.TreasurySettings || mongoose.model('TreasurySettings', treasurySettingsSchema);

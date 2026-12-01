const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const multer = require('multer');
const TreasuryContribution = require('../models/TreasuryContribution');
const TreasuryExpense = require('../models/TreasuryExpense');
const TreasurySettings = require('../models/TreasurySettings');
const User = require('../models/User');
const {
  isCloudinaryConfigured,
  uploadDocument,
  ALLOWED_DOCUMENT_MIME_TYPES,
} = require('../utils/cloudinary');

// ─── Multer in-memory upload (up to 10 MB, accepts .jfif/.jpg/.jpeg/.png/.webp/.pdf) ──
const ALLOWED_EXT_REGEX = /\.(jfif|jpe?g|png|webp|pdf)$/i;

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase().trim();
    const origName = (file.originalname || '').toLowerCase().trim();
    const isMimeAllowed =
      ALLOWED_DOCUMENT_MIME_TYPES.includes(mime) ||
      mime === 'image/jfif' ||
      mime === 'image/pjpeg';
    const isExtAllowed = ALLOWED_EXT_REGEX.test(origName);

    if (isMimeAllowed || isExtAllowed) {
      return cb(null, true);
    }
    cb(new Error(`نوع الملف غير مدعوم (${file.mimetype || origName}). يُرجى رفع صورة JFIF/JPG/PNG/WEBP أو PDF فقط.`));
  },
});

const handleReceiptUpload = (req, res, next) => {
  try {
    memoryUpload.single('receipt')(req, res, (err) => {
      if (err) {
        const origin = req.headers.origin;
        if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ success: false, message: 'حجم الملف يتجاوز الحد الأقصى (10 ميجابايت).' });
        }
        return res.status(400).json({ success: false, message: err.message || 'فشل رفع الملف.' });
      }
      next();
    });
  } catch (unexpectedErr) {
    const origin = req.headers.origin;
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    return res.status(400).json({ success: false, message: unexpectedErr.message || 'خطأ في معالجة الملف المرفق.' });
  }
};

const isValidObjectId = (id) =>
  Boolean(id && mongoose.Types.ObjectId.isValid(String(id)) && /^[a-fA-F0-9]{24}$/.test(String(id)));

const resolveUserRecord = async (userPayload = {}) => {
  const rawId = userPayload._id || userPayload.id;
  if (isValidObjectId(rawId)) {
    const byId = await User.findById(rawId).select('_id fullName name email role isAdmin status').lean();
    if (byId) return byId;
  }
  if (userPayload.email) {
    const byEmail = await User.findOne({ email: String(userPayload.email).toLowerCase().trim() })
      .select('_id fullName name email role isAdmin status')
      .lean();
    if (byEmail) return byEmail;
  }
  const nameToFind = userPayload.fullName || userPayload.name;
  if (nameToFind) {
    const byName = await User.findOne({
      $or: [{ fullName: nameToFind }, { name: nameToFind }],
    })
      .select('_id fullName name email role isAdmin status')
      .lean();
    if (byName) return byName;
  }
  if (userPayload.isAdmin || userPayload.role === 'admin') {
    const adminUser = await User.findOne({ $or: [{ role: 'admin' }, { isAdmin: true }] })
      .select('_id fullName name email role isAdmin status')
      .lean();
    if (adminUser) return adminUser;
  }
  return null;
};

// ─── Middleware: requireAuth ────────────────────────────────────────────────────
const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers['x-auth-token'] || '';
    if (!authHeader) return res.status(401).json({ success: false, message: 'تسجيل الدخول مطلوب.' });

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
    if (!token) return res.status(401).json({ success: false, message: 'تسجيل الدخول مطلوب.' });

    // Admin shortcut tokens -> resolve real MongoDB admin User if available
    if (token.startsWith('ssa_token_admin_') || token === 'admin' || token === 'admin_token') {
      const adminUser = await resolveUserRecord({ role: 'admin', isAdmin: true });
      req.user = adminUser
        ? { ...adminUser, role: 'admin', isAdmin: true }
        : { role: 'admin', isAdmin: true, fullName: 'إدارة الرابطة', name: 'إدارة الرابطة' };
      return next();
    }

    // Legacy ssa_token_<id>_ pattern
    if (token.startsWith('ssa_token_')) {
      const parts = token.split('_');
      const possibleId = parts[2];
      if (possibleId && possibleId.match(/^[a-fA-F0-9]{24}$/)) {
        try {
          const found = await User.findById(possibleId).select('_id fullName name email role isAdmin status').lean();
          if (found) { req.user = found; return next(); }
        } catch (dbErr) {
          console.warn('[Treasury] requireAuth DB lookup error:', dbErr.message);
        }
      }
      return res.status(401).json({ success: false, message: 'جلسة غير صالحة.' });
    }

    // JWT
    if (token.includes('.')) {
      try {
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || 'ssa_default_fallback_jwt_secret_key_2026';
        const decoded = jwt.verify(token, JWT_SECRET);
        const resolved = await resolveUserRecord(decoded);
        req.user = resolved ? { ...decoded, ...resolved } : decoded;
        return next();
      } catch {
        return res.status(401).json({ success: false, message: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.' });
      }
    }

    return res.status(401).json({ success: false, message: 'توكن المصادقة غير صالح.' });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'خطأ في التحقق من الهوية.', error: err.message });
  }
};

// ─── Middleware: requireAdmin (Main Super Admin ONLY) ────────────────────────
const requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers['x-auth-token'] || '';
    if (!authHeader) return res.status(401).json({ success: false, message: 'تسجيل دخول المشرف مطلوب.' });

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();

    if (token.startsWith('ssa_token_admin_') || token === 'admin' || token === 'admin_token') {
      req.user = { role: 'admin', isAdmin: true };
      return next();
    }

    if (token.startsWith('ssa_token_')) {
      const parts = token.split('_');
      const possibleId = parts[2];
      if (possibleId && isValidObjectId(possibleId)) {
        const found = await User.findById(possibleId).select('_id fullName name email role isAdmin isTreasuryAdmin').lean();
        if (found && (found.role === 'admin' || found.isAdmin === true)) {
          req.user = found;
          return next();
        }
      }
      return res.status(403).json({ success: false, message: 'غير مصرح: هذا الإجراء مخصص للمشرف العام فقط.' });
    }

    if (token.includes('.')) {
      try {
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || 'ssa_default_fallback_jwt_secret_key_2026';
        const decoded = jwt.verify(token, JWT_SECRET);
        const resolved = await resolveUserRecord(decoded);
        const effective = resolved ? { ...decoded, ...resolved } : decoded;
        if (effective && (effective.role === 'admin' || effective.isAdmin === true)) {
          req.user = effective;
          return next();
        }
      } catch {
        return res.status(401).json({ success: false, message: 'انتهت صلاحية جلسة المشرف.' });
      }
    }

    return res.status(403).json({ success: false, message: 'غير مصرح: يلزم صلاحية المشرف العام.' });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'خطأ في التحقق من صلاحية المشرف.', error: err.message });
  }
};

// ─── Middleware: requireTreasuryAdmin (Main Admin OR Delegated isTreasuryAdmin) ─
const requireTreasuryAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers['x-auth-token'] || '';
    if (!authHeader) return res.status(401).json({ success: false, message: 'تسجيل الدخول مطلوب.' });

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();

    if (token.startsWith('ssa_token_admin_') || token === 'admin' || token === 'admin_token') {
      req.user = { role: 'admin', isAdmin: true, isTreasuryAdmin: true };
      return next();
    }

    if (token.startsWith('ssa_token_')) {
      const parts = token.split('_');
      const possibleId = parts[2];
      if (possibleId && isValidObjectId(possibleId)) {
        const found = await User.findById(possibleId).select('_id fullName name email role isAdmin isTreasuryAdmin').lean();
        if (found && (found.role === 'admin' || found.isAdmin === true || found.isTreasuryAdmin === true)) {
          req.user = found;
          return next();
        }
      }
      return res.status(403).json({ success: false, message: 'غير مصرح: هذا الإجراء مخصص لأعضاء الأمانة المالية والمشرفين فقط.' });
    }

    if (token.includes('.')) {
      try {
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || 'ssa_default_fallback_jwt_secret_key_2026';
        const decoded = jwt.verify(token, JWT_SECRET);
        const resolved = await resolveUserRecord(decoded);
        const effective = resolved ? { ...decoded, ...resolved } : decoded;
        if (effective && (effective.role === 'admin' || effective.isAdmin === true || effective.isTreasuryAdmin === true)) {
          req.user = effective;
          return next();
        }
      } catch {
        return res.status(401).json({ success: false, message: 'انتهت صلاحية الجلسة.' });
      }
    }

    return res.status(403).json({ success: false, message: 'غير مصرح: يلزم صلاحية الأمانة المالية.' });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'خطأ في التحقق من صلاحية الأمانة المالية.', error: err.message });
  }
};

// ─── Helper: get ISO week key ───────────────────────────────────────────────────
function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

// ══════════════════════════════════════════════════════════════════════════════
//  0. GET /api/treasury/settings  &  PUT /api/treasury/settings
// ══════════════════════════════════════════════════════════════════════════════
router.get('/settings', async (req, res) => {
  try {
    let settings = await TreasurySettings.findOne({ key: 'default' }).lean();
    if (!settings) {
      const created = await TreasurySettings.create({ key: 'default' });
      settings = created.toObject();
    }
    return res.json({ success: true, data: settings });
  } catch (err) {
    console.error('[Treasury] get settings error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل جلب إعدادات الحسابات.', error: err.message });
  }
});

router.put('/settings', requireTreasuryAdmin, async (req, res) => {
  try {
    const { vodafoneCash, instapay, bankak, whatsapp, weeklyAmount } = req.body || {};

    const updateFields = {};
    if (vodafoneCash) {
      updateFields.vodafoneCash = {
        number: String(vodafoneCash.number || '').trim(),
        holderName: String(vodafoneCash.holderName || '').trim(),
      };
    }
    if (instapay) {
      updateFields.instapay = {
        number: String(instapay.number || '').trim(),
        holderName: String(instapay.holderName || '').trim(),
      };
    }
    if (bankak) {
      updateFields.bankak = {
        number: String(bankak.number || '').trim(),
        holderName: String(bankak.holderName || '').trim(),
      };
    }
    if (whatsapp) {
      updateFields.whatsapp = {
        number: String(whatsapp.number || '').trim(),
        holderName: String(whatsapp.holderName || 'واتساب إرسال الإشعار').trim(),
      };
    }
    if (weeklyAmount !== undefined && Number(weeklyAmount) > 0) {
      updateFields.weeklyAmount = Number(weeklyAmount);
    }

    const rawUpdaterId = req.user?._id || req.user?.id || null;
    if (isValidObjectId(rawUpdaterId)) {
      updateFields.updatedBy = rawUpdaterId;
    }

    const updated = await TreasurySettings.findOneAndUpdate(
      { key: 'default' },
      { $set: updateFields, $setOnInsert: { key: 'default' } },
      { new: true, upsert: true }
    ).lean();

    return res.json({
      success: true,
      message: 'تم حفظ وتحديث أرقام الحسابات بنجاح.',
      data: updated,
    });
  } catch (err) {
    console.error('[Treasury] update settings error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل تحديث أرقام الحسابات.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  1. GET /api/treasury/summary  — Real-time financial totals
// ══════════════════════════════════════════════════════════════════════════════
router.get('/summary', async (req, res) => {
  try {
    const [approvedResult, expensesResult, pendingCount, currentWeekApproved] = await Promise.all([
      TreasuryContribution.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      TreasuryExpense.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      TreasuryContribution.countDocuments({ status: 'pending' }),
      TreasuryContribution.distinct('student', {
        status: 'approved',
        weekLabel: getISOWeekKey(),
      }),
    ]);

    const totalCollected = approvedResult[0]?.total || 0;
    const totalExpenses = expensesResult[0]?.total || 0;

    return res.json({
      success: true,
      data: {
        totalCollected,
        totalExpenses,
        currentBalance: totalCollected - totalExpenses,
        pendingCount,
        approvedContributorsCount: currentWeekApproved.length,
      },
    });
  } catch (err) {
    console.error('[Treasury] summary error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل جلب ملخص الخزينة.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  2. GET /api/treasury/weeks  — Available weeks + per-student status board
// ══════════════════════════════════════════════════════════════════════════════
router.get('/weeks', async (req, res) => {
  try {
    const selectedWeek = req.query.week || getISOWeekKey();
    const isAllWeeks = selectedWeek === 'all';

    // All distinct weeks that have any contribution
    const availableWeeks = await TreasuryContribution.distinct('weekLabel');
    const currentWeekKey = getISOWeekKey();
    if (!availableWeeks.includes(currentWeekKey)) availableWeeks.unshift(currentWeekKey);
    if (!isAllWeeks && !availableWeeks.includes(selectedWeek)) availableWeeks.unshift(selectedWeek);
    availableWeeks.sort().reverse();

    // Contributions for the selected week (or all weeks when selectedWeek === 'all')
    const contribQuery = isAllWeeks ? {} : { weekLabel: selectedWeek };
    const contributions = await TreasuryContribution.find(contribQuery)
      .select('student studentName amount status paymentMethod receiptUrl rejectionReason createdAt reviewedAt weekLabel')
      .sort({ createdAt: -1 })
      .lean();

    // All active / approved students for the board
    const allStudents = await User.find({ status: 'approved' })
      .select('_id fullName name')
      .lean();

    // Map contributions by student id AND fallback by normalized studentName (for legacy null student)
    const contribMap = {};
    const contribByName = {};
    const normName = (n) => (n || '').trim().toLowerCase();

    contributions.forEach((c) => {
      if (c.student) {
        const id = String(c.student);
        if (!contribMap[id]) contribMap[id] = [];
        contribMap[id].push(c);
      } else if (c.studentName) {
        const key = normName(c.studentName);
        if (!contribByName[key]) contribByName[key] = [];
        contribByName[key].push(c);
      }
    });

    // Student totals (overall, all weeks) with studentName fallback
    const allApproved = await TreasuryContribution.find({ status: 'approved' })
      .select('student studentName amount')
      .lean();
    const totalsById = {};
    const totalsByName = {};
    allApproved.forEach((c) => {
      if (c.student) {
        const id = String(c.student);
        totalsById[id] = (totalsById[id] || 0) + (c.amount || 0);
      } else if (c.studentName) {
        const key = normName(c.studentName);
        totalsByName[key] = (totalsByName[key] || 0) + (c.amount || 0);
      }
    });

    // Build status board
    const board = allStudents.map((s) => {
      const id = String(s._id);
      const fullKey = normName(s.fullName);
      const shortKey = normName(s.name);
      const stuContribs = [
        ...(contribMap[id] || []),
        ...(fullKey ? (contribByName[fullKey] || []) : []),
        ...(shortKey && shortKey !== fullKey ? (contribByName[shortKey] || []) : []),
      ];

      let status = 'unpaid';
      let contribution = null;
      if (stuContribs.length > 0) {
        const approved = stuContribs.find((c) => c.status === 'approved');
        const pending = stuContribs.find((c) => c.status === 'pending');
        if (approved) { status = 'approved'; contribution = approved; }
        else if (pending) { status = 'pending'; contribution = pending; }
        else { status = 'rejected'; contribution = stuContribs[0]; }
      }

      const totalPaid =
        (totalsById[id] || 0) +
        (fullKey ? (totalsByName[fullKey] || 0) : 0) +
        (shortKey && shortKey !== fullKey ? (totalsByName[shortKey] || 0) : 0);

      // In "all" weeks view, mark as approved if totalPaid > 0
      if (isAllWeeks && totalPaid > 0) {
        status = 'approved';
      }

      return {
        studentId: id,
        studentName: s.fullName || s.name || 'طالب',
        status,
        contribution,
        totalPaid,
      };
    });

    return res.json({
      success: true,
      data: {
        selectedWeek,
        availableWeeks,
        board,
        currentWeekKey,
      },
    });
  } catch (err) {
    console.error('[Treasury] weeks error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل جلب بيانات الأسابيع.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  3. GET /api/treasury/contributions  — All contributions (admin / treasury admin)
// ══════════════════════════════════════════════════════════════════════════════
router.get('/contributions', requireTreasuryAdmin, async (req, res) => {
  try {
    const { status, week } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (week) filter.weekLabel = week;

    const contributions = await TreasuryContribution.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, count: contributions.length, data: contributions });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل جلب المساهمات.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  4. GET /api/treasury/my-contributions  — Logged-in student's own contributions
// ══════════════════════════════════════════════════════════════════════════════
router.get('/my-contributions', requireAuth, async (req, res) => {
  try {
    const rawUserId = req.user?._id || req.user?.id;
    const validUserId = isValidObjectId(rawUserId) ? rawUserId : null;
    const nameCandidates = [req.user?.fullName, req.user?.name].filter(Boolean);

    const orFilters = [];
    if (validUserId) orFilters.push({ student: validUserId });
    if (nameCandidates.length > 0) {
      orFilters.push({ student: null, studentName: { $in: nameCandidates } });
    }

    if (orFilters.length === 0) {
      return res.json({ success: true, data: [], totalPaid: 0 });
    }

    const contributions = await TreasuryContribution.find({ $or: orFilters })
      .sort({ createdAt: -1 })
      .lean();

    const totalPaid = contributions
      .filter((c) => c.status === 'approved')
      .reduce((sum, c) => sum + (c.amount || 0), 0);

    return res.json({ success: true, data: contributions, totalPaid });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل جلب مساهماتك.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  5. POST /api/treasury/contributions  — Submit weekly payment (student)
// ══════════════════════════════════════════════════════════════════════════════
router.post('/contributions', requireAuth, handleReceiptUpload, async (req, res) => {
  try {
    const resolvedUser = await resolveUserRecord(req.user || {});
    const rawUserId = resolvedUser?._id || req.user?._id || req.user?.id;
    const validStudentId = isValidObjectId(rawUserId) ? rawUserId : null;
    const { weekLabel, amount, paymentMethod } = req.body || {};

    if (!weekLabel) return res.status(400).json({ success: false, message: 'تحديد الأسبوع مطلوب.' });
    if (!paymentMethod) return res.status(400).json({ success: false, message: 'طريقة الدفع مطلوبة.' });

    // Prevent duplicate active submission for same student + week (when student ObjectId exists)
    if (validStudentId) {
      const existing = await TreasuryContribution.findOne({
        student: validStudentId,
        weekLabel,
        status: { $in: ['pending', 'approved'] },
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message:
            existing.status === 'approved'
              ? 'لقد تم تأكيد مساهمتك لهذا الأسبوع مسبقاً.'
              : 'لديك طلب مساهمة قيد المراجعة لهذا الأسبوع.',
        });
      }
    }

    // Upload receipt if provided
    let receiptUrl = '';
    if (req.file) {
      if (isCloudinaryConfigured()) {
        try {
          const result = await uploadDocument(req.file, {
            folder: 'cairo_univ_portal/treasury/receipts',
          });
          receiptUrl = result.secure_url;
        } catch (uploadErr) {
          console.warn('[Treasury] Receipt upload warning:', uploadErr.message);
        }
      }
    }

    // Fetch student name safely (fallback for admin shortcut tokens)
    const studentName =
      resolvedUser?.fullName ||
      resolvedUser?.name ||
      req.user?.fullName ||
      req.user?.name ||
      ((req.user?.isAdmin || req.user?.role === 'admin') ? 'إدارة الرابطة' : 'طالب');

    const contribution = await TreasuryContribution.create({
      student: validStudentId,
      studentName,
      weekLabel: String(weekLabel).trim(),
      amount: Number(amount) || 20,
      paymentMethod: String(paymentMethod).trim(),
      receiptUrl,
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      message: 'تم إرسال إيصال الدفع بنجاح وهو قيد المراجعة من قِبل المشرف.',
      data: contribution,
    });
  } catch (err) {
    console.error('[Treasury] submit contribution error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل إرسال المساهمة.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  6. PATCH /api/treasury/contributions/:id/review  — Admin / Treasury Admin approve/reject
// ══════════════════════════════════════════════════════════════════════════════
router.patch('/contributions/:id/review', requireTreasuryAdmin, async (req, res) => {
  try {
    const { action, rejectionReason } = req.body; // action: "approve" | "reject"

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'الإجراء يجب أن يكون "approve" أو "reject".' });
    }

    const contribution = await TreasuryContribution.findById(req.params.id);
    if (!contribution) return res.status(404).json({ success: false, message: 'لم يتم العثور على هذه المساهمة.' });

    if (contribution.status !== 'pending') {
      return res.status(409).json({ success: false, message: 'تمت مراجعة هذه المساهمة مسبقاً.' });
    }

    const rawReviewerId = req.user?._id || req.user?.id || null;
    const reviewerId = isValidObjectId(rawReviewerId) ? rawReviewerId : null;
    contribution.status = action === 'approve' ? 'approved' : 'rejected';
    contribution.reviewedBy = reviewerId;
    contribution.reviewedAt = new Date();
    if (action === 'reject' && rejectionReason) {
      contribution.rejectionReason = rejectionReason;
    }

    await contribution.save();

    return res.json({
      success: true,
      message: action === 'approve' ? 'تم قبول المساهمة وإضافتها للخزينة.' : 'تم رفض المساهمة.',
      data: contribution,
    });
  } catch (err) {
    console.error('[Treasury] review contribution error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل مراجعة المساهمة.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  6.1 DELETE /api/treasury/contributions/:id  — Delete single contribution
// ══════════════════════════════════════════════════════════════════════════════
router.delete('/contributions/:id', requireTreasuryAdmin, async (req, res) => {
  try {
    const deleted = await TreasuryContribution.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'لم يتم العثور على هذه المساهمة.' });
    }
    return res.json({ success: true, message: 'تم حذف الإيصال بنجاح وإعادة احتساب الإجمالي.' });
  } catch (err) {
    console.error('[Treasury] delete contribution error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل حذف الإيصال.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  6.2 DELETE /api/treasury/reset  — Super Admin ONLY: wipe all test data
// ══════════════════════════════════════════════════════════════════════════════
router.delete('/reset', requireAdmin, async (req, res) => {
  try {
    const [contribRes, expenseRes] = await Promise.all([
      TreasuryContribution.deleteMany({}),
      TreasuryExpense.deleteMany({}),
    ]);
    return res.json({
      success: true,
      message: 'تم تصفير بيانات الخزينة بالكامل بنجاح.',
      deletedContributions: contribRes.deletedCount || 0,
      deletedExpenses: expenseRes.deletedCount || 0,
    });
  } catch (err) {
    console.error('[Treasury] reset error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل تصفير بيانات الخزينة.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  7. GET /api/treasury/expenses  — Public expense log
// ══════════════════════════════════════════════════════════════════════════════
router.get('/expenses', async (req, res) => {
  try {
    const expenses = await TreasuryExpense.find()
      .sort({ spentAt: -1 })
      .lean();
    return res.json({ success: true, count: expenses.length, data: expenses });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل جلب المصروفات.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  8. POST /api/treasury/expenses  — Admin / Treasury Admin: record new expense
// ══════════════════════════════════════════════════════════════════════════════
router.post('/expenses', requireTreasuryAdmin, handleReceiptUpload, async (req, res) => {
  try {
    const { title, category, amount, description, spentAt } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'عنوان المصروف مطلوب.' });
    if (!amount || Number(amount) <= 0) return res.status(400).json({ success: false, message: 'مبلغ المصروف يجب أن يكون موجباً.' });

    let receiptUrl = '';
    if (req.file && isCloudinaryConfigured()) {
      try {
        const result = await uploadDocument(req.file, { folder: 'cairo_univ_portal/treasury/expenses' });
        receiptUrl = result.secure_url;
      } catch (uploadErr) {
        console.warn('[Treasury] Expense receipt upload warning:', uploadErr.message);
      }
    }

    const rawCreatorId = req.user?._id || req.user?.id || null;
    const expense = await TreasuryExpense.create({
      title,
      category: category || 'أخرى',
      amount: Number(amount),
      description: description || '',
      receiptUrl,
      spentAt: spentAt ? new Date(spentAt) : new Date(),
      createdBy: isValidObjectId(rawCreatorId) ? rawCreatorId : null,
    });

    return res.status(201).json({ success: true, message: 'تم تسجيل المصروف وخصمه من الخزينة.', data: expense });
  } catch (err) {
    console.error('[Treasury] record expense error:', err.message);
    return res.status(500).json({ success: false, message: 'فشل تسجيل المصروف.', error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
//  9. DELETE /api/treasury/expenses/:id  — Admin / Treasury Admin: remove expense
// ══════════════════════════════════════════════════════════════════════════════
router.delete('/expenses/:id', requireTreasuryAdmin, async (req, res) => {
  try {
    const expense = await TreasuryExpense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'لم يتم العثور على هذا المصروف.' });
    return res.json({ success: true, message: 'تم حذف المصروف بنجاح.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'فشل حذف المصروف.', error: err.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const User = require('../models/User');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../utils/emailService');
const { sendRegistrationSMS } = require('../utils/smsService');

const {
  isCloudinaryConfigured,
  uploadDocument,
  ALLOWED_DOCUMENT_MIME_TYPES,
} = require('../utils/cloudinary');

const JWT_SECRET = process.env.JWT_SECRET || 'ssa_default_fallback_jwt_secret_key_2026';

// إعداد Multer في الذاكرة لدعم رفع وثائق الكاميرا عالية الدقة حتى 20MB مع الفحص الصارم لـ MIME
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // دعم كاميرات الهواتف حتى 20 ميجابايت
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase().trim();
    if (ALLOWED_DOCUMENT_MIME_TYPES.includes(mime)) {
      cb(null, true);
    } else {
      cb(new Error(`نوع الملف غير مدعوم (${file.mimetype}). يرجى رفع ملف بصيغة JPG, PNG, WEBP, أو PDF فقط.`));
    }
  },
});

const handleMemoryUpload = (req, res, next) => {
  memoryUpload.any()(req, res, (err) => {
    if (err) {
      console.warn('Memory upload note/error:', err.message);
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'حجم الملف المرفق يتجاوز الحد الأقصى المسموح به (20 ميجابايت).',
          error: err.message,
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'خطأ أثناء استلام الملف المرفق.',
        error: err.message,
      });
    }
    next();
  });
};

// مسار التهيئة السريعة لحساب الأدمن للطوارئ (Emergency Setup Admin Endpoint)
router.get('/setup-admin', async (req, res) => {
  try {
    const email = 'mussab@gmail.com';
    const plainPassword = '123456789';
    const name = 'مصعب طارق (المدير العام)';
    const role = 'admin';

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);

    let user = await User.findOne({
      email: { $regex: new RegExp(`^${email}$`, 'i') },
    });

    if (user) {
      user.fullName = name;
      user.name = name;
      user.password = hashedPassword;
      user.role = role;
      user.status = 'approved';
      user.verificationStatus = 'verified';
      user.phone = user.phone || '01000000000';
      user.studentId = user.studentId || 'ADMIN-MUSSAB';
      user.department = user.department || 'إدارة الرابطة';
      user.academicLevel = user.academicLevel || 'هيئة إدارية';
      await user.save();
    } else {
      user = await User.create({
        fullName: name,
        name: name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: role,
        phone: '01000000000',
        whatsapp: '01000000000',
        cairoAddress: 'مقر الرابطة - كلية العلوم جامعة القاهرة',
        residence: 'مقر الرابطة - كلية العلوم جامعة القاهرة',
        studentId: 'ADMIN-MUSSAB',
        academicId: 'ADMIN-MUSSAB',
        department: 'إدارة الرابطة',
        academicLevel: 'هيئة إدارية',
        academicYear: 'هيئة إدارية',
        status: 'approved',
        verificationStatus: 'verified',
      });
    }

    res.json({
      success: true,
      message: 'Admin account initialized successfully',
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        verificationStatus: user.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Setup Admin error:', error.message, error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize admin account',
      error: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
    });
  }
});

// مسارات الاستجابة لطلبات OPTIONS و GET لفحص جاهزية المسار
router.options(['/', '/register', '/survey', '/auth/register', '/api/register', '/api/auth/register'], (req, res) => {
  res.status(200).end();
});

router.get(['/', '/register', '/survey', '/auth/register', '/api/register', '/api/auth/register'], (req, res) => {
  res.status(200).json({
    success: true,
    message: 'نقطة نهاية تسجيل الطلاب نشطة وجاهزة لاستقبال طلبات POST.',
  });
});

// مسار إنشاء حساب وتسجيل طالب جديد (Full Detailed Multi-Section Registration)
router.post(
  ['/', '/register', '/survey', '/auth/register', '/api/register', '/api/auth/register'],
  handleMemoryUpload,
  async (req, res) => {
  try {
    const {
      name,
      fullName,
      email,
      password,
      age,
      phone,
      whatsapp,
      residence,
      cairoAddress,
      department,
      academicLevel,
      academicYear,
      studentId,
      academicId,
      nationalId,
      passportOrNationalId,
      emergencyContact,
      emergencyContactName,
      emergencyContactRelation,
      emergencyContactPhone,
      idDocument,
      nationalIdPhoto,
    } = req.body || {};

    const cleanName = (fullName || name || '').trim();
    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanPassword = (password || '').trim();
    const cleanPhone = (phone || '').trim();
    const cleanWhatsapp = (whatsapp || phone || '').trim();
    const cleanDepartment = (department || 'الكيمياء منفرد').trim();
    const cleanAcademicLevel = (academicLevel || academicYear || 'المستوى الأول').trim();
    const cleanAddress = (cairoAddress || residence || 'القاهرة، مصر').trim();
    const cleanEmergencyName = (emergencyContactName || emergencyContact || '').trim();
    const cleanEmergencyRelation = (emergencyContactRelation || 'الوالد / الوالدة').trim();
    const cleanEmergencyPhone = (emergencyContactPhone || '').trim();
    const cleanNationalId = (passportOrNationalId || nationalId || studentId || '').trim();
    const cleanIdDoc = (req.body?.idCardUrl || idDocument || nationalIdPhoto || '').trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال الاسم الرباعي والبريد الإلكتروني وكلمة المرور.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'صيغة البريد الإلكتروني غير صحيحة.',
      });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف.',
      });
    }

    // التحقق من وجود المستخدم مسبقاً
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'البريد الإلكتروني مسجل بالفعل.',
      });
    }

    // تشفير كلمة المرور
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(cleanPassword, salt);

    // معالجة الوثائق وإيصالات السداد (receipt, idCard, academicProof) عبر Streaming Chunked Upload
    let receiptUrl = '';
    let idCardUrl = '';
    let academicProofUrl = '';

    // 1. معالجة الملفات المرفوعة عبر Multer في الذاكرة (Memory Streams)
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        const field = (file.fieldname || '').toLowerCase();
        let docCategory = 'idCard';
        if (field.includes('receipt') || field.includes('payment')) {
          docCategory = 'receipt';
        } else if (field.includes('proof') || field.includes('academic')) {
          docCategory = 'academicProof';
        } else if (field.includes('id') || field.includes('card') || field.includes('national') || field.includes('doc')) {
          docCategory = 'idCard';
        }

        try {
          if (isCloudinaryConfigured()) {
            const uploaded = await uploadDocument(file, {
              folder: `cairo_univ_portal/${docCategory}`,
              filename: `${docCategory}_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`,
            });
            if (docCategory === 'receipt') receiptUrl = uploaded.secure_url;
            else if (docCategory === 'idCard') idCardUrl = uploaded.secure_url;
            else if (docCategory === 'academicProof') academicProofUrl = uploaded.secure_url;
          }
        } catch (uploadErr) {
          console.error(`[Upload Error for ${field}]:`, uploadErr.message);
          return res.status(400).json({
            success: false,
            message: `خطأ أثناء رفع ملف ${field}: ${uploadErr.message}`,
          });
        }
      }
    }

    // 2. معالجة الروابط أو Base64 الممررة في جسم الطلب (req.body)
    const rawReceipt = req.body?.receiptUrl || req.body?.receiptImage || req.body?.receipt;
    const rawIdCard = req.body?.idCardUrl || req.body?.idDocument || req.body?.nationalIdPhoto || req.body?.idCard;
    const rawAcademicProof = req.body?.academicProofUrl || req.body?.academicProof;

    if (!receiptUrl && rawReceipt) {
      if (typeof rawReceipt === 'string' && rawReceipt.startsWith('http')) {
        receiptUrl = rawReceipt;
      } else if (typeof rawReceipt === 'string' && rawReceipt.startsWith('data:')) {
        if (isCloudinaryConfigured()) {
          try {
            const uploaded = await uploadDocument(rawReceipt, {
              folder: 'cairo_univ_portal/receipt',
              filename: `receipt_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`,
            });
            receiptUrl = uploaded.secure_url;
          } catch (e) {
            console.error('[Base64 Receipt Upload Error]:', e.message);
            return res.status(400).json({ success: false, message: e.message });
          }
        }
      }
    }

    if (!idCardUrl && rawIdCard) {
      if (typeof rawIdCard === 'string' && rawIdCard.startsWith('http')) {
        idCardUrl = rawIdCard;
      } else if (typeof rawIdCard === 'string' && rawIdCard.startsWith('data:')) {
        if (isCloudinaryConfigured()) {
          try {
            const uploaded = await uploadDocument(rawIdCard, {
              folder: 'cairo_univ_portal/idCard',
              filename: `idCard_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`,
            });
            idCardUrl = uploaded.secure_url;
          } catch (e) {
            console.error('[Base64 ID Card Upload Error]:', e.message);
            return res.status(400).json({ success: false, message: e.message });
          }
        }
      }
    }

    if (!academicProofUrl && rawAcademicProof) {
      if (typeof rawAcademicProof === 'string' && rawAcademicProof.startsWith('http')) {
        academicProofUrl = rawAcademicProof;
      } else if (typeof rawAcademicProof === 'string' && rawAcademicProof.startsWith('data:')) {
        if (isCloudinaryConfigured()) {
          try {
            const uploaded = await uploadDocument(rawAcademicProof, {
              folder: 'cairo_univ_portal/academicProof',
              filename: `academicProof_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`,
            });
            academicProofUrl = uploaded.secure_url;
          } catch (e) {
            console.error('[Base64 Academic Proof Upload Error]:', e.message);
            return res.status(400).json({ success: false, message: e.message });
          }
        }
      }
    }

    // إنشاء وحفظ المستخدم مع تخزين الروابط السحابية الآمنة فقط (بدون أي سلاسل Base64 في MongoDB)
    const newUser = new User({
      name: cleanName,
      fullName: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      age: age ? age.toString().trim() : '20',
      phone: cleanPhone || '01000000000',
      whatsapp: cleanWhatsapp || '01000000000',
      residence: cleanAddress,
      cairoAddress: cleanAddress,
      department: cleanDepartment,
      academicLevel: cleanAcademicLevel,
      academicYear: cleanAcademicLevel,
      studentId: cleanNationalId || `SSA-${Math.floor(100000 + Math.random() * 900000)}`,
      academicId: cleanNationalId || `SSA-${Math.floor(100000 + Math.random() * 900000)}`,
      passportOrNationalId: cleanNationalId,
      emergencyContact: cleanEmergencyName,
      emergencyContactName: cleanEmergencyName,
      emergencyContactRelation: cleanEmergencyRelation,
      emergencyContactPhone: cleanEmergencyPhone,
      idCardUrl: idCardUrl,
      idDocument: idCardUrl,
      receiptUrl: receiptUrl,
      academicProofUrl: academicProofUrl,
      role: 'user',
      status: 'pending',
      verificationStatus: 'pending',
      isApproved: false,
      isAdmin: false,
    });

    const savedUser = await newUser.save();

    // البث الحي اللحظي الفوري عبر Socket.IO للوحة تحكم الإدارة (Real-time Admin Dashboard)
    const io = req.io || req.app?.get('io');
    if (io) {
      const studentPayload = {
        _id: savedUser._id ? savedUser._id.toString() : savedUser.id,
        id: savedUser._id ? savedUser._id.toString() : savedUser.id,
        fullName: savedUser.fullName || savedUser.name,
        name: savedUser.name || savedUser.fullName,
        email: savedUser.email,
        phone: savedUser.phone,
        whatsapp: savedUser.whatsapp,
        residence: savedUser.residence,
        cairoAddress: savedUser.cairoAddress,
        department: savedUser.department,
        academicLevel: savedUser.academicLevel,
        academicYear: savedUser.academicYear,
        studentId: savedUser.studentId,
        academicId: savedUser.academicId,
        passportOrNationalId: savedUser.passportOrNationalId,
        emergencyContactName: savedUser.emergencyContactName,
        emergencyContactPhone: savedUser.emergencyContactPhone,
        emergencyContactRelation: savedUser.emergencyContactRelation,
        idCardUrl: savedUser.idCardUrl,
        idDocument: savedUser.idDocument,
        receiptUrl: savedUser.receiptUrl,
        academicProofUrl: savedUser.academicProofUrl,
        role: savedUser.role || 'user',
        status: savedUser.status || 'pending',
        verificationStatus: savedUser.verificationStatus || 'pending',
        isApproved: false,
        isAdmin: false,
        createdAt: savedUser.createdAt || new Date().toISOString(),
      };
      io.emit('new_registration', studentPayload);
      io.emit('new_request', studentPayload);
    }

    // إرسال بريد الترحيب في الخلفية
    try {
      sendWelcomeEmail(savedUser).catch(() => {});
    } catch (e) {}

    return res.status(201).json({
      success: true,
      message: 'تم إرسال استمارة التسجيل واعتماد العضوية بنجاح!',
      user: {
        _id: savedUser._id,
        name: savedUser.name,
        fullName: savedUser.fullName,
        email: savedUser.email,
        role: savedUser.role,
        status: savedUser.status,
        verificationStatus: savedUser.verificationStatus,
        department: savedUser.department,
        academicLevel: savedUser.academicLevel,
        createdAt: savedUser.createdAt,
      },
    });
  } catch (error) {
    console.error('Registration Error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'حدث خطأ أثناء التسجيل. يرجى المحاولة مرة أخرى.',
    });
  }
});

// مسار رفع الوثائق المستقل عبر Chunked Streaming (Standalone Document Upload Endpoint)
router.post('/upload-doc', handleMemoryUpload, async (req, res) => {
  try {
    let fileToUpload = req.file;
    if (!fileToUpload && req.files && req.files.length > 0) {
      fileToUpload = req.files[0];
    }
    const rawFile = fileToUpload || req.body?.file || req.body?.document || req.body?.image;
    if (!rawFile) {
      return res.status(400).json({ success: false, message: 'لم يتم إرسال أي ملف للرفع.' });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(500).json({ success: false, message: 'Cloudinary غير مهيأ في الخادم.' });
    }

    const folder = req.body?.folder || 'cairo_univ_portal/documents';
    const uploaded = await uploadDocument(rawFile, {
      folder,
      filename: `doc_${Date.now()}`,
    });

    return res.status(200).json({
      success: true,
      message: 'تم رفع الوثيقة بنجاح!',
      url: uploaded.secure_url,
      secure_url: uploaded.secure_url,
      format: uploaded.format,
      bytes: uploaded.bytes,
    });
  } catch (err) {
    console.error('Upload Doc Error:', err.message);
    return res.status(400).json({
      success: false,
      message: err.message || 'خطأ أثناء رفع الوثيقة.',
    });
  }
});

// مسار تسجيل الدخول (Login)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', req.body?.email);

    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanPassword = (password || '').trim();

    console.log('Normalized email for login:', cleanEmail);

    if (!cleanEmail || !cleanPassword) {
      console.log('Login rejected: missing email or password');
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
      });
    }

    // 1. حسابات الأدمن الأساسية وتوفير الحساب التلقائي (Emergency Auto-Seed / Admin Pass)
    if (
      (cleanEmail === 'mussab@gmail.com' && cleanPassword === '123456789') ||
      (cleanEmail === 'admin@ssa.com' && cleanPassword === 'admin123')
    ) {
      const targetEmail = cleanEmail;
      const targetName = cleanEmail === 'mussab@gmail.com' ? 'مصعب طارق (المدير العام)' : 'المكتب التنفيذي للرابطة (المدير العام)';
      let adminInDb = null;
      try {
        adminInDb = await User.findOne({ email: targetEmail });
        if (!adminInDb) {
          console.log(`Auto-seeding emergency admin user for [${targetEmail}] into MongoDB...`);
          const salt = await bcrypt.genSalt(10);
          const hash = await bcrypt.hash(cleanPassword, salt);
          adminInDb = new User({
            fullName: targetName,
            name: targetName,
            email: targetEmail,
            password: hash,
            phone: '01000000000',
            whatsapp: '01000000000',
            cairoAddress: 'مقر الرابطة - كلية العلوم جامعة القاهرة',
            residence: 'مقر الرابطة - كلية العلوم جامعة القاهرة',
            studentId: targetEmail === 'mussab@gmail.com' ? 'ADMIN-MUSSAB' : 'SSA-ADMIN-001',
            academicId: targetEmail === 'mussab@gmail.com' ? 'ADMIN-MUSSAB' : 'SSA-ADMIN-001',
            department: 'إدارة الرابطة',
            academicLevel: 'هيئة إدارية',
            academicYear: 'هيئة إدارية',
            verificationStatus: 'verified',
            status: 'approved',
            role: 'admin',
          });
          await adminInDb.save();
          console.log(`✅ Successfully auto-seeded admin [${targetEmail}] into MongoDB.`);
        } else {
          // التأكد من الرتبة والحالة
          let needSave = false;
          if (adminInDb.role !== 'admin' || adminInDb.verificationStatus !== 'verified' || adminInDb.status !== 'approved') {
            adminInDb.role = 'admin';
            adminInDb.status = 'approved';
            adminInDb.verificationStatus = 'verified';
            needSave = true;
          }
          const isPassValid = await bcrypt.compare(cleanPassword, adminInDb.password).catch(() => false);
          if (!isPassValid && adminInDb.password !== cleanPassword) {
            const salt = await bcrypt.genSalt(10);
            adminInDb.password = await bcrypt.hash(cleanPassword, salt);
            needSave = true;
          }
          if (needSave) {
            await adminInDb.save();
            console.log(`✅ Updated existing admin [${targetEmail}] in MongoDB.`);
          }
        }
      } catch (dbErr) {
        console.error('MongoDB Admin auto-seed / sync error:', dbErr.message);
      }

      console.log(`✅ Admin login successful for [${targetEmail}]`);
      return res.json({
        success: true,
        token: `ssa_token_admin_${Date.now()}`,
        user: {
          _id: adminInDb ? adminInDb._id : 'admin_default_id',
          fullName: targetName,
          name: targetName,
          email: targetEmail,
          role: 'admin',
          verificationStatus: 'verified',
          status: 'approved',
          department: 'إدارة الرابطة',
        },
      });
    }

    // 2. التحقق من قاعدة بيانات MongoDB لجميع المستخدمين
    const user = await User.findOne({ email: cleanEmail });
    console.log('MongoDB user query result:', user ? { id: user._id, email: user.email, role: user.role } : 'Not Found');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'بيانات الدخول غير صحيحة، يرجى التأكد من البريد الإلكتروني.',
      });
    }

    // فحص كلمة المرور
    let isMatch = false;
    if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
      isMatch = await bcrypt.compare(cleanPassword, user.password);
    } else {
      isMatch = user.password === cleanPassword;
    }

    console.log(`Password match result for [${cleanEmail}]:`, isMatch);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور غير صحيحة، يرجى المحاولة مرة أخرى.',
      });
    }

    // فحص ما إذا كان الحساب مرفوضاً من قبل الإدارة
    const isRejected = (user.verificationStatus === 'rejected' || user.status === 'rejected') && user.role !== 'admin';
    if (isRejected) {
      return res.status(403).json({
        success: false,
        isRejected: true,
        message: 'تم رفض طلب تسجيلك بواسطة إدارة الرابطة. يرجى التواصل مع الإدارة لإعادة تفعيل الحساب.',
      });
    }

    const isApproved = user.verificationStatus === 'verified' || user.verificationStatus === 'approved' || user.status === 'approved';
    const isPending = !isApproved && !isRejected;
    const finalVerificationStatus = isApproved ? 'verified' : isRejected ? 'rejected' : 'pending';
    const finalStatus = isApproved ? 'approved' : isRejected ? 'rejected' : 'pending';

    const userPayload = {
      _id: user._id,
      fullName: user.fullName || user.name,
      email: user.email,
      phone: user.phone,
      whatsapp: user.whatsapp,
      age: user.age,
      cairoAddress: user.cairoAddress,
      studentId: user.studentId,
      department: user.department,
      academicLevel: user.academicLevel,
      idDocument: user.idDocument,
      idCardUrl: user.idCardUrl,
      emergencyContactName: user.emergencyContactName,
      emergencyContactPhone: user.emergencyContactPhone,
      verificationStatus: finalVerificationStatus,
      status: finalStatus,
      role: user.role || 'user',
      isTreasuryAdmin: Boolean(user.isTreasuryAdmin),
    };

    console.log(`✅ Login response for [${cleanEmail}], role: ${userPayload.role}, isPending: ${isPending}`);
    res.json({
      success: true,
      isPending,
      isApproved,
      message: isPending ? 'طلبك قيد المراجعة والتدقيق بواسطة إدارة الرابطة' : 'تم تسجيل الدخول بنجاح',
      token: `ssa_token_${user._id}_${Date.now()}`,
      user: userPayload,
    });
  } catch (error) {
    console.error('❌ خطأ في تسجيل الدخول:', error.message, error.stack);
    res.status(500).json({
      success: false,
      message: 'خطأ في الخادم أثناء تسجيل الدخول.',
      error: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
    });
  }
});

// مسار الاستعلام المباشر عن حالة اعتماد الطالب (Live Status Check)
router.get('/status/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanEmail) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مطلوب.' });
    }

    const user = await User.findOne({ email: cleanEmail }).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'المستخدم غير مسجل في قاعدة البيانات.' });
    }

    const isRejected = user.verificationStatus === 'rejected' || user.status === 'rejected';
    const isApproved = !isRejected && (user.verificationStatus === 'verified' || user.verificationStatus === 'approved' || user.status === 'approved');

    res.json({
      success: true,
      isRejected,
      verificationStatus: isRejected ? 'rejected' : (isApproved ? 'verified' : (user.verificationStatus || 'pending')),
      status: isRejected ? 'rejected' : (isApproved ? 'approved' : (user.status || 'pending')),
      role: user.role || 'user',
      isTreasuryAdmin: Boolean(user.isTreasuryAdmin),
      user: {
        _id: user._id,
        fullName: user.fullName || user.name,
        email: user.email,
        studentId: user.studentId,
        department: user.department,
        verificationStatus: isRejected ? 'rejected' : (isApproved ? 'verified' : (user.verificationStatus || 'pending')),
        status: isRejected ? 'rejected' : (isApproved ? 'approved' : (user.status || 'pending')),
        role: user.role || 'user',
      isTreasuryAdmin: Boolean(user.isTreasuryAdmin),
      },
    });
  } catch (error) {
    console.error('Live Status Check Error:', error.message, error.stack);
    res.status(500).json({
      success: false,
      message: 'خطأ أثناء التحقق من حالة المستخدم.',
      error: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
    });
  }
});

// مسار الاستعلام العام الشامل برقم القيد أو الرقم الأكاديمي أو البريد أو الهاتف (Status Tracker Inquiry)
router.get('/status-check/:query', async (req, res) => {
  try {
    const rawQuery = (req.params.query || '').trim();
    if (!rawQuery) {
      return res.status(400).json({ success: false, message: 'يرجى إدخال رقم القيد أو البريد الإلكتروني للاستعلام.' });
    }

    const cleanQuery = rawQuery.toLowerCase();
    const queryRegex = new RegExp(`^${rawQuery}$`, 'i');

    const searchConditions = [
      { studentId: queryRegex },
      { academicId: queryRegex },
      { email: cleanQuery },
      { phone: rawQuery },
      { passportOrNationalId: rawQuery },
    ];

    if (rawQuery.match(/^[0-9a-fA-F]{24}$/)) {
      searchConditions.push({ _id: rawQuery });
    }

    const user = await User.findOne({ $or: searchConditions }).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        found: false,
        message: 'لم يتم العثور على طالب بهذ الرقم الأكاديمي أو البيانات المدخلة في السجل المركزي.',
      });
    }

    const isRejected = user.verificationStatus === 'rejected' || user.status === 'rejected';
    const isApproved =
      !isRejected &&
      (user.verificationStatus === 'verified' || user.verificationStatus === 'approved' || user.status === 'approved');

    const statusKey = isRejected ? 'rejected' : isApproved ? 'approved' : 'pending';
    const statusLabel = isRejected
      ? 'مرفوض ❌'
      : isApproved
        ? 'عضو معتمد ✅'
        : 'قيد المراجعة والاعتماد ⏳';

    res.json({
      success: true,
      found: true,
      statusKey,
      statusLabel,
      isApproved,
      isRejected,
      isPending: !isApproved && !isRejected,
      student: {
        _id: user._id,
        fullName: user.fullName || user.name,
        email: user.email,
        studentId: user.studentId || user.academicId || 'SSA-STUDENT',
        department: user.department || 'كلية العلوم',
        academicYear: user.academicYear || user.academicLevel || 'المستوى الأول',
        statusKey,
        statusLabel,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Status Check API Error:', error.message, error.stack);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في النظام أثناء الاستعلام عن حالة الحساب.',
      error: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
    });
  }
});

// مسار طلب استعادة كلمة المرور وإرسال الرابط/الرمز عبر البريد الإلكتروني (Forgot Password)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال البريد الإلكتروني المسجل في البوابة.',
      });
    }

    const user = await User.findOne({
      email: { $regex: new RegExp(`^${cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'لم يتم العثور على حساب مسجل بهذا البريد الإلكتروني. يرجى التأكد من كتابة البريد بشكل صحيح.',
      });
    }

    // توليد رمز تحقق عشوائي آمن
    const rawToken = crypto.randomBytes(24).toString('hex');

    // حفظ التوكن وصلاحيته (30 دقيقة)
    user.resetPasswordToken = rawToken;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    // استخراج رابط الواجهة الأمامية من الطلب أو البيئة
    let baseUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || 'https://cairo-univ-portal.com';
    const originHeader = req.headers.origin || req.headers.referer;
    if (originHeader) {
      try {
        baseUrl = new URL(originHeader).origin;
      } catch (e) {}
    }

    const resetUrl = `${baseUrl.replace(/\/+$/, '')}/reset-password/${rawToken}`;

    // إرسال البريد الإلكتروني
    const emailResult = await sendPasswordResetEmail(user, resetUrl, rawToken);

    return res.status(200).json({
      success: true,
      message: 'تم إرسال رابط ورمز استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح. يرجى مراجعة صندوق الوارد.',
      previewUrl: emailResult.previewUrl || undefined,
      expiresInMinutes: 30,
    });
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'حدث خطأ في الخادم أثناء معالجة طلب استعادة كلمة المرور.',
      error: error.message,
    });
  }
});

// مسار التحقق من الرمز وإعادة تعيين كلمة المرور الجديدة (Reset Password)
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword, password } = req.body;
    const cleanToken = (token || '').trim();
    const resolvedPassword = (newPassword || password || '').trim();

    if (!cleanToken) {
      return res.status(400).json({
        success: false,
        message: 'رمز أو توكن الاستعادة مطلوب.',
      });
    }

    if (!resolvedPassword || resolvedPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور الجديدة يجب أن تحتوي على 6 أحرف على الأقل.',
      });
    }

    // فحص صلاحية التوكن والمدة الزمنية
    const user = await User.findOne({
      resetPasswordToken: cleanToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'رمز أو رابط الاستعادة غير صالح أو انتهت صلاحيته (مدة الصلاحية 30 دقيقة). يرجى طلب رابط جديد.',
      });
    }

    // تشفير كلمة المرور وتحديث المستخدم وتفريغ التوكن
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(resolvedPassword, salt);
    user.resetPasswordToken = '';
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'تم إعادة تعيين كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إعادة تعيين كلمة المرور.',
      error: error.message,
    });
  }
});

module.exports = router;
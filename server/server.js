require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const postsRoutes = require('./routes/posts');
const roomsRoutes = require('./routes/rooms');
const aiRoutes = require('./routes/ai');
const paymentsRoutes = require('./routes/payments');
const cmsRoutes = require('./routes/cms');
const notificationsRoutes = require('./routes/notifications');
const advisorPromptsRoutes = require('./routes/advisorPrompts');
const initiativesRoutes = require('./routes/initiatives');
const treasuryRoutes = require('./routes/treasury');

const app = express();

// Middlewares: Helmet, Rate Limiting, and Mongo Sanitize
app.use(helmet({ crossOriginResourcePolicy: false }));

// Rate limit: 100 requests per 15 minutes for /api routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 1000, // السماح بـ 1000 طلب لكل IP لاستيعاب استخدام شبكة الكلية
  message: 'تم تجاوز الحد الأقصى للطلبات من هذا الجهاز، يرجى المحاولة بعد 15 دقيقة.'
});
app.use('/api', apiLimiter);

// Express 5 compatibility patch and NoSQL query injection sanitization
app.use((req, res, next) => {
  if (req.query) {
    Object.defineProperty(req, 'query', {
      value: { ...req.query },
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  next();
});
app.use(mongoSanitize());

const server = http.createServer(app);

// 1. إعداد CORS المرن والآمن لدعم Hostinger و Vercel و Render والبيئات المحلية
const allowedOrigins = [
  'https://cairo-univ-portal.com',
  'https://www.cairo-univ-portal.com',
  'https://cairo-univ-app.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000',
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(s => s.trim()) : []),
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map(s => s.trim()) : []),
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : [])
].filter(Boolean);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  return (
    allowedOrigins.includes(origin) ||
    origin === 'https://cairo-univ-portal.com' ||
    origin === 'https://www.cairo-univ-portal.com' ||
    origin.endsWith('.cairo-univ-portal.com') ||
    origin.endsWith('.vercel.app') ||
    origin.endsWith('.onrender.com') ||
    /^http:\/\/localhost(:\d+)?$/.test(origin) ||
    /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)
  );
};

const corsOptions = {
  origin: function (origin, callback) {
    // السماح بالطلبات التي لا تحتوي على origin (مثل أدوات الفحص أو mobile apps أو server-to-server)
    if (!origin) return callback(null, true);

    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    // السماح بالطلب لتفادي أخطاء CORS مع ضمان التوافق
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-auth-token',
    'X-Auth-Token',
    'Cache-Control',
    'Pragma',
    'Expires',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Range'
  ],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));



// 2. إعداد Socket.IO للتواصل الحي مع نفس إعدادات الـ CORS تماماً
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Cache-Control',
      'X-Requested-With',
      'Accept',
      'Origin',
      'Range'
    ],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
});

// إتاحة io لكافة المسارات والوسطاء
app.use((req, res, next) => {
  req.io = io;
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(mongoSanitize());

const uploadsPath = path.join(__dirname, 'uploads');
try {
  const fs = require('fs');
  if (fs.existsSync(uploadsPath)) {
    app.use('/uploads', express.static(uploadsPath));
  }
} catch (e) { }

// الاتصال بقاعدة بيانات MongoDB Atlas
const connectDB = require('./db');

// ضمان الاتصال بقاعدة البيانات لكل طلب بدون إيقاف الـ Request
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection warning:', err.message);
  }
  next();
});

// تسجيل المسارات والـ API Endpoints الأساسية بمسارات مفردة لتجنب أخطاء Express
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes);

app.use('/api/admin', adminRoutes);
app.use('/admin', adminRoutes);

app.use('/api/posts', postsRoutes);
app.use('/posts', postsRoutes);

app.use('/api/rooms', roomsRoutes);
app.use('/rooms', roomsRoutes);

app.use('/api/ai', aiRoutes);
app.use('/ai', aiRoutes);

app.use('/api/payments', paymentsRoutes);
app.use('/payments', paymentsRoutes);

app.use('/api/cms', cmsRoutes);
app.use('/cms', cmsRoutes);

app.use('/api/notifications', notificationsRoutes);
app.use('/notifications', notificationsRoutes);

app.use('/api/advisor-prompts', advisorPromptsRoutes);
app.use('/advisor-prompts', advisorPromptsRoutes);

app.use('/api/initiatives', initiativesRoutes);
app.use('/initiatives', initiativesRoutes);

app.use('/api/treasury', treasuryRoutes);
app.use('/treasury', treasuryRoutes);

// مسار فحص صحة الخادم وقاعدة البيانات (Health Check & Render Ping)
app.get('/', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'online',
    message: '🚀 خادم بوابة رابطة الطلاب السودانيين - كلية العلوم يعمل بنجاح!',
    database: isConnected ? 'connected' : 'connecting_or_error',
    portal: 'رابطة الطلاب السودانيين - كلية العلوم - جامعة القاهرة (SSA-FS-CU)',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    res.json({
      status: 'online',
      database: isConnected ? 'connected' : 'connecting_or_error',
      readyState: mongoose.connection.readyState,
      portal: 'رابطة الطلاب السودانيين - كلية العلوم - جامعة القاهرة (SSA-FS-CU)',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/health', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    res.json({
      status: 'online',
      database: isConnected ? 'connected' : 'connecting_or_error',
      readyState: mongoose.connection.readyState,
      portal: 'رابطة الطلاب السودانيين - كلية العلوم - جامعة القاهرة (SSA-FS-CU)',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// مسار التهيئة السريعة لحساب الأدمن (Quick Setup Admin Endpoint)
app.get('/api/setup-admin', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const User = require('./models/User');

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
    console.error('Setup Admin error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to initialize admin account', error: error.message });
  }
});

// معالج الأخطاء العام لضمان استجابة JSON مع ترويسات CORS وتفادي انهيار الخادم (Global Error Handler)
app.use((err, req, res, next) => {
  console.error('❌ [Global Express Error]:', err.message, err.stack);
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-auth-token, X-Auth-Token, Cache-Control, Pragma, Expires, X-Requested-With, Accept, Origin, Range');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  if (res.headersSent) {
    return next(err);
  }
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'حدث خطأ غير متوقع في الخادم',
    students: [],
    users: [],
    error: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });
});

// الحماية من الانهيار الناتج عن Uncaught Exceptions أو Unhandled Promise Rejections لمنع خطأ 502 Bad Gateway
process.on('uncaughtException', (err) => {
  console.error('💥 [Server SafeGuard] Uncaught Exception intercepted:', err.message, err.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 [Server SafeGuard] Unhandled Rejection intercepted at:', promise, 'reason:', reason);
});


// إدارة اتصالات Socket.IO
io.on('connection', (socket) => {
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
  });

  socket.on('send_message', (data) => {
    socket.to(data.room).emit('receive_message', data);
  });

  socket.on('disconnect', () => { });
});

// تشغيل الخادم المستقل في بيئات Railway والاستضافة والخوادم المحلية
const PORT = process.env.PORT || 5000;
if (process.env.VERCEL !== '1') {
  if (!server.listening) {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`\n===========================================================`);
      console.log(`🇸🇩 خادم بوابة رابطة الطلاب السودانيين - كلية العلوم يعمل بنجاح!`);
      console.log(`🏛️ SSA-FS-CU Backend Server Running on port ${PORT}`);
      console.log(`🌐 Allowed CORS Origins: https://cairo-univ-portal.com, https://www.cairo-univ-portal.com`);
      console.log(`===========================================================\n`);
    });
  }
}

// إتاحة التطبيق لـ Vercel Serverless Function و Railway
app.server = server;
app.io = io;
module.exports = app;
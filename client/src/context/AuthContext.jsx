import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

import { API_BASE } from '../config/api';

/**
 * دالة تعقيم كائن المستخدم قبل تخزينه في localStorage لمنع حدوث QuotaExceededError
 * تقوم بحذف أي سلاسل بيانات Base64 كبيرة (receiptImage, idCardImage, إلخ)
 * وتحافظ فقط على الروابط السحابية الآمنة (Cloudinary Secure URLs).
 */
export const sanitizeUserForStorage = (userData) => {
  if (!userData || typeof userData !== 'object') return null;

  const sanitized = { ...userData };

  // حذف الحقول القديمة التي كانت تحفظ Base64
  delete sanitized.receiptImage;
  delete sanitized.idCardImage;
  delete sanitized.academicProof;
  delete sanitized.academicProofImage;
  delete sanitized.nationalIdPhoto;

  // فحص كافة الحقول وحذف أي نص يبدأ بـ data: أو يزيد طوله عن 1000 حرف
  for (const key of Object.keys(sanitized)) {
    const val = sanitized[key];
    if (typeof val === 'string') {
      if (val.startsWith('data:') || val.length > 1000) {
        delete sanitized[key];
      }
    }
  }

  // الاحتفاظ بالروابط السحابية الصحيحة فقط
  if (userData.receiptUrl && typeof userData.receiptUrl === 'string' && userData.receiptUrl.startsWith('http')) {
    sanitized.receiptUrl = userData.receiptUrl;
  }
  if (userData.idCardUrl && typeof userData.idCardUrl === 'string' && userData.idCardUrl.startsWith('http')) {
    sanitized.idCardUrl = userData.idCardUrl;
  }
  if (userData.academicProofUrl && typeof userData.academicProofUrl === 'string' && userData.academicProofUrl.startsWith('http')) {
    sanitized.academicProofUrl = userData.academicProofUrl;
  }

  return sanitized;
};

/**
 * غلاف آمن لـ localStorage.setItem مع معالجة استثناءات المتصفح وحصص التخزين
 */
export const safeSetLocalStorage = (key, value) => {
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn(`[safeSetLocalStorage] Failed to set "${key}":`, err.message);
    if (err.name === 'QuotaExceededError' || err.code === 22 || err.number === -2147024882) {
      try {
        // تفريغ القوائم الثانوية المحفوظة محلياً لإنقاذ الجلسة الحالية
        localStorage.removeItem('pending_users');
        localStorage.removeItem('rejected_users');
        localStorage.removeItem('approved_users');
        const serialized = typeof value === 'string' ? value : JSON.stringify(value);
        localStorage.setItem(key, serialized);
        return true;
      } catch (retryErr) {
        console.error('[safeSetLocalStorage] Retry after cleanup also failed:', retryErr.message);
      }
    }
    return false;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('currentUser') || localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // مزامنة دورية وحفظ بيانات المستخدم بعد تعقيمها وحمايتها من تجاوز حصة التخزين
  useEffect(() => {
    if (user) {
      const sanitized = sanitizeUserForStorage(user);
      safeSetLocalStorage('currentUser', sanitized);
      safeSetLocalStorage('user', sanitized);
    } else {
      try {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('user');
      } catch (e) {}
    }
  }, [user]);

  // فحص مباشر للحالة من قاعدة البيانات المركزية عند تحميل التطبيق أو وجود مستخدم مسجل
  useEffect(() => {
    if (!user || !user.email || user.email === 'admin@ssa.com') return;

    let isMounted = true;
    const checkLiveStatus = async () => {
      try {
        const res = await axios.get(`${API_BASE}/auth/status/${encodeURIComponent(user.email)}`);
        if (res.data && res.data.success && isMounted) {
          const isUserRejected =
            res.data.isRejected ||
            res.data.verificationStatus === 'rejected' ||
            res.data.status === 'rejected';

          if (isUserRejected && user.role !== 'admin') {
            setUser(null);
            localStorage.removeItem('currentUser');
            localStorage.removeItem('user');

            try {
              const rejectedUsers = JSON.parse(localStorage.getItem('rejected_users') || '[]');
              const cleanRejected = rejectedUsers.filter((u) => u.email?.toLowerCase() !== user.email.toLowerCase());
              localStorage.setItem(
                'rejected_users',
                JSON.stringify([...cleanRejected, { ...user, verificationStatus: 'rejected', status: 'rejected' }])
              );
            } catch (e) {}
            return;
          }

          const isApproved =
            res.data.verificationStatus === 'verified' ||
            res.data.verificationStatus === 'approved' ||
            res.data.status === 'approved';

          if (
            isApproved &&
            (user.verificationStatus !== 'verified' ||
              user.status !== 'approved' ||
              Boolean(user.isTreasuryAdmin) !== Boolean(res.data.isTreasuryAdmin))
          ) {
            const updatedUser = {
              ...user,
              verificationStatus: 'verified',
              status: 'approved',
              role: res.data.role || user.role || 'user',
              isTreasuryAdmin: Boolean(res.data.isTreasuryAdmin),
            };
            setUser(updatedUser);

            // تنظيف التخزين المحلي فوراً
            try {
              const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
              const cleanPending = pendingUsers.filter((u) => u.email?.toLowerCase() !== user.email.toLowerCase());
              localStorage.setItem('pending_users', JSON.stringify(cleanPending));

              const rejectedUsers = JSON.parse(localStorage.getItem('rejected_users') || '[]');
              const cleanRejected = rejectedUsers.filter((u) => u.email?.toLowerCase() !== user.email.toLowerCase());
              localStorage.setItem('rejected_users', JSON.stringify(cleanRejected));

              const approvedUsers = JSON.parse(localStorage.getItem('approved_users') || '[]');
              const filtered = approvedUsers.filter((u) => u.email?.toLowerCase() !== user.email.toLowerCase());
              localStorage.setItem('approved_users', JSON.stringify([...filtered, updatedUser]));
            } catch (e) {}
          }
        }
      } catch (err) {
        // فحص في التخزين المحلي كبديل
        try {
          const rejectedUsers = JSON.parse(localStorage.getItem('rejected_users') || '[]');
          const localRejected = rejectedUsers.find((u) => u.email?.toLowerCase() === user.email.toLowerCase());
          if (localRejected && user.role !== 'admin' && isMounted) {
            setUser(null);
            localStorage.removeItem('currentUser');
            localStorage.removeItem('user');
            return;
          }

          const approvedUsers = JSON.parse(localStorage.getItem('approved_users') || '[]');
          const localApproved = approvedUsers.find((u) => u.email?.toLowerCase() === user.email.toLowerCase());
          if (localApproved && isMounted && (user.verificationStatus !== 'verified' || user.status !== 'approved')) {
            setUser({
              ...user,
              verificationStatus: 'verified',
              status: 'approved',
              role: localApproved.role || user.role || 'user',
            });
          }
        } catch (e) {}
      }
    };

    checkLiveStatus();
    return () => {
      isMounted = false;
    };
  }, [user?.email]);

  // 1. تسجيل مستخدم جديد عبر المسار المعتمد المتوافق مع البيئة
  const register = async (userData) => {
    const registerUrl = `${API_BASE}/auth/register`;

    try {
      const res = await axios.post(registerUrl, userData, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      });

      if (res.data && (res.data.success || res.status === 200 || res.status === 201)) {
        const savedUser = res.data.user || userData;
        try {
          const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
          const cleanPending = pendingUsers.filter(
            (u) => u.email?.toLowerCase() !== savedUser.email?.toLowerCase()
          );
          const studentRecord = {
            ...userData,
            ...savedUser,
            role: savedUser.role || 'user',
            status: 'pending',
            verificationStatus: 'pending',
            isApproved: false,
          };
          localStorage.setItem('pending_users', JSON.stringify([studentRecord, ...cleanPending]));
        } catch (e) {}

        return {
          success: true,
          user: res.data.user || userData,
          message: res.data.message || 'تم إرسال استمارة التسجيل واعتماد العضوية بنجاح!',
        };
      } else {
        return {
          success: false,
          message: res.data?.message || 'تعذر إتمام عملية التسجيل.',
        };
      }
    } catch (err) {
      // محاولة احتياطية على /api/register في حال تعذر المسار الرئيسي
      if (err.response?.status === 404 || err.response?.status === 405) {
        try {
          const fallbackRes = await axios.post(`${API_BASE}/register`, userData, {
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
          });
          if (fallbackRes.data && (fallbackRes.data.success || fallbackRes.status === 200 || fallbackRes.status === 201)) {
            const savedUser = fallbackRes.data.user || userData;
            try {
              const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
              const cleanPending = pendingUsers.filter(
                (u) => u.email?.toLowerCase() !== savedUser.email?.toLowerCase()
              );
              const studentRecord = {
                ...userData,
                ...savedUser,
                role: savedUser.role || 'user',
                status: 'pending',
                verificationStatus: 'pending',
                isApproved: false,
              };
              localStorage.setItem('pending_users', JSON.stringify([studentRecord, ...cleanPending]));
            } catch (e) {}

            return {
              success: true,
              user: fallbackRes.data.user || userData,
              message: fallbackRes.data.message || 'تم إرسال استمارة التسجيل واعتماد العضوية بنجاح!',
            };
          }
        } catch (fallbackErr) {
          // تجاهل الخطأ والاعتماد على رسالة الخطأ الأصلية
        }
      }

      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'حدث خطأ في استمارة التسجيل.';
      return { success: false, message: msg };
    }
  };

  // 2. تسجيل الدخول والتحقق الديناميكي المباشر من قاعدة البيانات المركزية
  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    // 1. فحص حساب الأدمن الأساسي المباشر
    if (
      (cleanEmail === 'mussab@gmail.com' && cleanPassword === '123456789') ||
      (cleanEmail === 'admin@ssa.com' && cleanPassword === 'admin123')
    ) {
      const isMussab = cleanEmail === 'mussab@gmail.com';
      const adminUser = {
        _id: isMussab ? 'admin_mussab_id' : 'admin_master_id',
        id: isMussab ? 'admin_mussab_id' : 'admin_master_id',
        fullName: isMussab ? 'مصعب طارق (المدير العام)' : 'المكتب التنفيذي للرابطة (المدير العام)',
        name: isMussab ? 'مصعب طارق (المدير العام)' : 'المكتب التنفيذي',
        email: cleanEmail,
        role: 'admin',
        verificationStatus: 'verified',
        status: 'approved',
        department: 'إدارة الرابطة',
      };

      try {
        const res = await axios.post(`${API_BASE}/auth/login`, { email: cleanEmail, password: cleanPassword });
        if (res.data?.success && res.data?.user) {
          const finalUser = {
            ...adminUser,
            ...res.data.user,
            role: 'admin',
            verificationStatus: 'verified',
            status: 'approved',
          };
          const authToken = res.data.token || `ssa_token_admin_${Date.now()}`;
          localStorage.setItem('token', authToken);
          localStorage.setItem('ssa_token', authToken);
          setUser(finalUser);
          return { success: true, user: finalUser };
        }
      } catch (err) {
        console.log('Server admin sync note, proceeding with master admin credentials:', err?.message);
      }

      const defaultAdminToken = `ssa_token_admin_${Date.now()}`;
      localStorage.setItem('token', defaultAdminToken);
      localStorage.setItem('ssa_token', defaultAdminToken);
      setUser(adminUser);
      return { success: true, user: adminUser };
    }

    // 2. محاولة تسجيل الدخول عبر خادم وقاعدة بيانات MongoDB المركزية
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, { email: cleanEmail, password: cleanPassword });
      if (res.data && res.data.success && res.data.user) {
        let loggedUser = res.data.user;

        // التحقق من حالة الرفض
        if (
          (loggedUser.verificationStatus === 'rejected' || loggedUser.status === 'rejected') &&
          loggedUser.role !== 'admin'
        ) {
          return {
            success: false,
            isRejected: true,
            message: 'تم رفض طلب تسجيلك بواسطة إدارة الرابطة. يرجى التواصل مع الإدارة لإعادة تفعيل الحساب.',
          };
        }

        // ضبط وتطبيع الاسم
        loggedUser.name = loggedUser.name || loggedUser.fullName || 'طالب كلية العلوم';
        loggedUser.fullName = loggedUser.fullName || loggedUser.name;

        // التحقق مما إذا كان الطالب قد تم ترقيته إلى أدمن محلياً أو في قاعدة البيانات
        const approvedLocal = JSON.parse(localStorage.getItem('approved_users') || '[]');
        const localMatch = approvedLocal.find((u) => u.email?.toLowerCase() === cleanEmail);
        const adminLocal = JSON.parse(localStorage.getItem('admin_users') || '[]');
        const adminMatch = adminLocal.find((u) => u.email?.toLowerCase() === cleanEmail);

        if (loggedUser.role === 'admin' || (localMatch && localMatch.role === 'admin') || adminMatch) {
          loggedUser.role = 'admin';
          loggedUser.verificationStatus = 'verified';
          loggedUser.status = 'approved';
        }

        // فحص حالة الاعتماد
        const isApproved =
          loggedUser.verificationStatus === 'verified' ||
          loggedUser.verificationStatus === 'approved' ||
          loggedUser.status === 'approved' ||
          (localMatch && (localMatch.verificationStatus === 'verified' || localMatch.status === 'approved'));

        if (isApproved) {
          loggedUser.verificationStatus = 'verified';
          loggedUser.status = 'approved';

          // تنظيف أي بيانات معلقة أو مرفوضة قديمة للمستخدم المعتمد
          try {
            const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
            const cleanPending = pendingUsers.filter((u) => u.email?.toLowerCase() !== cleanEmail);
            localStorage.setItem('pending_users', JSON.stringify(cleanPending));

            const rejectedUsers = JSON.parse(localStorage.getItem('rejected_users') || '[]');
            const cleanRejected = rejectedUsers.filter((u) => u.email?.toLowerCase() !== cleanEmail);
            localStorage.setItem('rejected_users', JSON.stringify(cleanRejected));

            const filteredApproved = approvedLocal.filter((u) => u.email?.toLowerCase() !== cleanEmail);
            localStorage.setItem('approved_users', JSON.stringify([...filteredApproved, loggedUser]));
          } catch (e) {}

          if (res.data?.token) {
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('ssa_token', res.data.token);
          }
          setUser(loggedUser);
          return { success: true, user: loggedUser };
        } else {
          // حساب جديد قيد المراجعة والتدقيق (Pending)
          loggedUser.verificationStatus = 'pending';
          loggedUser.status = 'pending';
          if (res.data?.token) {
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('ssa_token', res.data.token);
          }
          setUser(loggedUser);
          return {
            success: true,
            isPending: true,
            user: loggedUser,
            message: 'طلبك قيد المراجعة والتدقيق بواسطة إدارة الرابطة',
          };
        }
      }
    } catch (err) {
      if (err.response?.data?.isRejected) {
        return {
          success: false,
          isRejected: true,
          message:
            err.response.data.message ||
            'تم رفض طلب تسجيلك بواسطة إدارة الرابطة. يرجى التواصل مع الإدارة لإعادة تفعيل الحساب.',
        };
      }
      console.log('API Login note, checking local storage:', err.message);
    }

    // 3. التحقق المحلي في localStorage في حال عدم الاتصال بالسيرفر
    // فحص ما إذا كان الحساب مرفوضاً محلياً
    const rejectedUsers = JSON.parse(localStorage.getItem('rejected_users') || '[]');
    const rejectedFound = rejectedUsers.find(
      (u) => u.email?.trim().toLowerCase() === cleanEmail && (u.password === cleanPassword || !u.password)
    );
    if (rejectedFound && rejectedFound.role !== 'admin') {
      return {
        success: false,
        isRejected: true,
        message: 'تم رفض طلب تسجيلك بواسطة إدارة الرابطة. يرجى التواصل مع الإدارة لإعادة تفعيل الحساب.',
      };
    }

    const adminUsers = JSON.parse(localStorage.getItem('admin_users') || '[]');
    const adminFound = adminUsers.find(
      (u) => u.email?.trim().toLowerCase() === cleanEmail && u.password === cleanPassword
    );
    if (adminFound) {
      const u = {
        ...adminFound,
        name: adminFound.name || adminFound.fullName,
        fullName: adminFound.fullName || adminFound.name,
        role: 'admin',
        verificationStatus: 'verified',
        status: 'approved',
      };
      setUser(u);
      return { success: true, user: u };
    }

    const approvedUsers = JSON.parse(localStorage.getItem('approved_users') || '[]');
    const approvedFound = approvedUsers.find(
      (u) => u.email?.trim().toLowerCase() === cleanEmail && u.password === cleanPassword
    );
    if (approvedFound) {
      const userRole = approvedFound.role === 'admin' ? 'admin' : 'user';
      const u = {
        ...approvedFound,
        name: approvedFound.name || approvedFound.fullName,
        fullName: approvedFound.fullName || approvedFound.name,
        role: userRole,
        verificationStatus: 'verified',
        status: 'approved',
      };

      // إزالة من المعلقين والمرفوضين إن وجد
      try {
        const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
        const cleanPending = pendingUsers.filter((p) => p.email?.toLowerCase() !== cleanEmail);
        localStorage.setItem('pending_users', JSON.stringify(cleanPending));

        const cleanRejected = rejectedUsers.filter((r) => r.email?.toLowerCase() !== cleanEmail);
        localStorage.setItem('rejected_users', JSON.stringify(cleanRejected));
      } catch (e) {}

      setUser(u);
      return { success: true, user: u };
    }

    const pendingUsers = JSON.parse(localStorage.getItem('pending_users') || '[]');
    const pendingFound = pendingUsers.find(
      (u) => u.email?.trim().toLowerCase() === cleanEmail && (u.password === cleanPassword || !u.password)
    );
    if (pendingFound) {
      const u = {
        ...pendingFound,
        name: pendingFound.name || pendingFound.fullName,
        fullName: pendingFound.fullName || pendingFound.name,
        role: 'user',
        verificationStatus: 'pending',
        status: 'pending',
      };
      setUser(u);
      return {
        success: true,
        isPending: true,
        user: u,
        message: 'طلبك قيد المراجعة والتدقيق بواسطة إدارة الرابطة',
      };
    }

    return {
      success: false,
      message: 'بيانات الدخول غير صحيحة، يرجى التأكد من البريد الإلكتروني وكلمة المرور.',
    };
  };

  // 3. ترقية أو عزل الأدمن وتحديث الرتبة ديناميكياً
  const updateUserRole = (userId, newRole) => {
    // تحديث المستخدم الحالي إذا كان هو المعني
    if (user && (user._id === userId || user.id === userId || user.email === userId)) {
      const updatedCurrentUser = { ...user, role: newRole };
      setUser(updatedCurrentUser);
      const sanitized = sanitizeUserForStorage(updatedCurrentUser);
      safeSetLocalStorage('currentUser', sanitized);
      safeSetLocalStorage('user', sanitized);
    }

    // تحديث في قائمة الطلاب المعتمدين محلياً
    try {
      const approvedUsers = JSON.parse(localStorage.getItem('approved_users') || '[]');
      const updated = approvedUsers.map((u) => {
        if (u._id === userId || u.id === userId || u.email === userId) {
          return { ...u, role: newRole };
        }
        return u;
      });
      localStorage.setItem('approved_users', JSON.stringify(updated));

      // إذا كانت ترقية إلى أدمن نضيفه أيضاً في admin_users لضمان الدخول السريع
      if (newRole === 'admin') {
        const target = approvedUsers.find((u) => u._id === userId || u.id === userId || u.email === userId);
        if (target) {
          const admins = JSON.parse(localStorage.getItem('admin_users') || '[]');
          const filteredAdmins = admins.filter((a) => a.email?.toLowerCase() !== target.email?.toLowerCase());
          localStorage.setItem('admin_users', JSON.stringify([...filteredAdmins, { ...target, role: 'admin' }]));
        }
      } else {
        const target = approvedUsers.find((u) => u._id === userId || u.id === userId || u.email === userId);
        if (target) {
          const admins = JSON.parse(localStorage.getItem('admin_users') || '[]');
          const filteredAdmins = admins.filter((a) => a.email?.toLowerCase() !== target.email?.toLowerCase());
          localStorage.setItem('admin_users', JSON.stringify(filteredAdmins));
        }
      }
    } catch (e) {
      console.error(e);
    }

    // إرسال للخادم
    axios.patch(`${API_BASE}/admin/students/${userId}/role`, { role: newRole }).catch(() => {});
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('ssa_token');
  };

  const isAdmin = user?.role === 'admin';
  const isApproved =
    user?.verificationStatus === 'verified' ||
    user?.verificationStatus === 'approved' ||
    user?.status === 'approved' ||
    isAdmin;

  const isPending = !isApproved && (user?.verificationStatus === 'pending' || user?.status === 'pending');
  const isVerified = isApproved;

  // Caching & High-Level Pre-fetching for Registration Requests (SWR / Optimistic UI)
  const [pendingRequestsCache, setPendingRequestsCache] = useState(() => {
    try {
      const stored = localStorage.getItem('pending_users');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  const refreshPendingRequests = async () => {
    try {
      const token = localStorage.getItem('ssa_token') || localStorage.getItem('token');
      const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`${API_BASE}/admin/pending`, {
        headers: authHeaders,
        params: { _t: Date.now() },
      });
      const rawList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.students)
        ? res.data.students
        : Array.isArray(res.data?.users)
        ? res.data.users
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      const cleanList = rawList.filter((s) => {
        if (!s) return false;
        const email = (s.email || '').toLowerCase().trim();
        const studentId = (s.studentId || s.academicId || '').toString().trim();
        const id = (s._id || s.id || '').toString();
        return email !== 'mussab@gmail.com' && studentId !== 'ADMIN-MUSSAB' && id !== 'admin_root';
      });
      setPendingRequestsCache(cleanList);
      safeSetLocalStorage('pending_users', cleanList);
      return cleanList;
    } catch (err) {
      console.warn('[AuthContext] Background fetch of pending registration requests:', err.message);
      return null;
    }
  };

  useEffect(() => {
    if (isAdmin) {
      refreshPendingRequests();
    }
  }, [isAdmin]);

  const value = {
    user,
    setUser,
    isAuthenticated: !!user,
    isAdmin,
    isPending,
    isVerified,
    pendingRequestsCache,
    refreshPendingRequests,
    register,
    login,
    logout,
    updateUserRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
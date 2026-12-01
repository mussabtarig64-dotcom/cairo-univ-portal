import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
  Check,
  X,
  UserCheck,
  Clock,
  Search,
  Users,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Download,
  Eye,
  FileText,
  Megaphone,
  Plus,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  GraduationCap,
  Sparkles,
  PhoneCall,
  Palette,
  CheckCircle2,
  BarChart3,
  PieChart,
  TrendingUp,
  Bell,
  BellRing,
  Send,
  Radio,
  Moon,
  Flame,
  Wallet
} from 'lucide-react';

import { io } from 'socket.io-client';
import { API_BASE, SOCKET_URL } from '../config/api';

export default function AdminDashboard() {
  const {
    currentThemeKey,
    activeTheme,
    switchTheme,
    availableThemes,
    occasionMode,
    switchOccasionMode,
    currentOccasion,
    availableOccasions,
    customOccasionGreeting,
    saveOccasionGreeting,
  } = useTheme();
  const { user, updateUserRole, pendingRequestsCache, refreshPendingRequests } = useAuth();

  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'themes' | 'announcements' | 'kb' | 'analytics' | 'notifications'
  const [allStudents, setAllStudents] = useState(() => {
    try {
      const stored = localStorage.getItem('approved_users');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [pendingUsers, setPendingUsers] = useState(() => {
    try {
      const stored = localStorage.getItem('pending_users');
      const parsed = stored ? JSON.parse(stored) : [];
      return parsed.length > 0 ? parsed : (pendingRequestsCache || []);
    } catch (e) {
      return pendingRequestsCache || [];
    }
  });
  const [approvedUsers, setApprovedUsers] = useState(() => {
    try {
      const stored = localStorage.getItem('approved_users');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [rejectedUsers, setRejectedUsers] = useState(() => {
    try {
      const stored = localStorage.getItem('rejected_users');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [registrationSubFilter, setRegistrationSubFilter] = useState('pending'); // 'all' | 'pending' | 'approved'
  const [approvedRoleFilter, setApprovedRoleFilter] = useState('all'); // 'all' | 'admins'
  const [announcements, setAnnouncements] = useState([]);
  const [kbItems, setKbItems] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', content: '', isPinned: true });
  const [newNotif, setNewNotif] = useState({ title: '', message: '', type: 'general', link: '/posts' });
  const [themeSuccessMsg, setThemeSuccessMsg] = useState('');
  const [kbSuccessMsg, setKbSuccessMsg] = useState('');
  const [notifSuccessMsg, setNotifSuccessMsg] = useState('');
  const [notifErrorMsg, setNotifErrorMsg] = useState('');
  const [customGreetingInput, setCustomGreetingInput] = useState(customOccasionGreeting || '');
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingPerPage, setPendingPerPage] = useState(10);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSendingNotif, setIsSendingNotif] = useState(false);

  // مزامنة فورية وسريعة مع الـ Cache العالي المستوى
  useEffect(() => {
    if (pendingRequestsCache && Array.isArray(pendingRequestsCache) && pendingRequestsCache.length > 0) {
      setPendingUsers((prev) => (prev.length === 0 ? pendingRequestsCache : prev));
    }
  }, [pendingRequestsCache]);

  // مزامنة حقل نص العبارة تلقائياً عند وصول القيمة من الخادم أو ThemeContext
  useEffect(() => {
    if (customOccasionGreeting !== undefined && customOccasionGreeting !== null) {
      setCustomGreetingInput(customOccasionGreeting);
    }
  }, [customOccasionGreeting]);

  // حالة نموذج إضافة/تعديل أسئلة المستشار الأكاديمي
  const [newKbQuestion, setNewKbQuestion] = useState('');
  const [newKbAnswer, setNewKbAnswer] = useState('');
  const [newKbCategory, setNewKbCategory] = useState('general');
  const [newKbKeywords, setNewKbKeywords] = useState('');
  const [editingKbId, setEditingKbId] = useState(null);

  // جلب مباشر وموثوق لأسئلة المستشار الأكاديمي من MongoDB
  const fetchAdvisorPromptsLive = async () => {
    try {
      const res = await axios.get(`${API_BASE}/advisor-prompts`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
        params: {
          _t: Date.now(),
        },
      });
      const list = Array.isArray(res.data) ? res.data : (res.data?.prompts || res.data?.items || []);
      console.log(`🤖 [AdminDashboard] Loaded ${list.length} advisor prompts from MongoDB Atlas`);
      setKbItems(list);
      return list;
    } catch (err) {
      console.error('❌ [AdminDashboard] Error fetching advisor prompts:', err);
    }
    return null;
  };

  useEffect(() => {
    fetchAdvisorPromptsLive();

    const handleSyncEvent = (e) => {
      if (e.detail && Array.isArray(e.detail)) {
        setKbItems(e.detail);
      } else {
        fetchAdvisorPromptsLive();
      }
    };

    window.addEventListener('advisor_prompts_updated', handleSyncEvent);
    return () => {
      window.removeEventListener('advisor_prompts_updated', handleSyncEvent);
    };
  }, []);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(() => {
      loadDashboardData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const getAuthHeaders = () => {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('ssa_token') ||
      (user && (user.token || user._id)) ||
      '';

    return {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const isRootAdmin = (s) => {
    if (!s) return false;
    const email = (s.email || '').toLowerCase().trim();
    const studentId = (s.studentId || s.academicId || '').toString().trim();
    const id = (s._id || s.id || '').toString();
    return (
      email === 'mussab@gmail.com' ||
      studentId === 'ADMIN-MUSSAB' ||
      id === 'admin_root' ||
      (s.isAdmin === true && email === 'mussab@gmail.com')
    );
  };

  // جلب مباشر وفوري لطلبات التسجيل والاستبيان من قاعدة البيانات لضمان الثبات عند التحديث (Persistence)
  const fetchRegistrationRequests = async () => {
    try {
      const authHeaders = getAuthHeaders();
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
      const pendingList = rawList.filter((s) => !isRootAdmin(s));

      console.log(`📥 [AdminDashboard] Fetched ${pendingList.length} pending registration requests from DB`);

      // تحديث الحالة المحلية مع الحفاظ الكامل على أي طلبات فورية تم استلامها عبر Socket.IO دون استبدالها أو مسحها
      setPendingUsers((prev) => {
        const map = new Map();
        // إدراج الطلبات الواردة من السيرفر
        pendingList.forEach((u) => {
          const k = (u._id || u.id || u.email || '').toString().toLowerCase();
          if (k) map.set(k, u);
        });
        // الاحتفاظ بالطلبات اللحظية المضافة مسبقاً عبر Socket.io والتي لم تتزامن بعد
        prev.forEach((u) => {
          const k = (u._id || u.id || u.email || '').toString().toLowerCase();
          if (k && !map.has(k)) {
            map.set(k, u);
          }
        });
        const updated = Array.from(map.values());
        try {
          localStorage.setItem('pending_users', JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });
    } catch (err) {
      console.error('❌ [AdminDashboard] Failed to fetch registration requests directly from DB:', err.message);
    }
  };

  // 1. استرجاع طلبات التسجيل فور تحميل المكون لضمان عدم تأخرها أو فقدانها عند التحديث أو التنقل (Persistence)
  // 2. الاستماع اللحظي عبر Socket.IO لأحداث new_registration و new_request لإضافة الطلب فوراً في أعلى القائمة (Real-time)
  useEffect(() => {
    fetchRegistrationRequests();

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    const handleNewRequest = (newRequest) => {
      if (!newRequest || isRootAdmin(newRequest)) return;
      console.log('⚡ [AdminDashboard] Received real-time registration request via Socket.IO:', newRequest);
      const reqId = (newRequest._id || newRequest.id || '').toString();
      const reqEmail = (newRequest.email || '').toLowerCase().trim();

      // الإضافة الفورية في مقدمة مصفوفة طلبات التسجيل (Unshift to top) دون مسح الحالة الحالية
      setPendingUsers((prev) => {
        const alreadyExists = prev.some(
          (u) =>
            (reqId && (u._id === reqId || u.id === reqId)) ||
            (reqEmail && u.email && u.email.toLowerCase().trim() === reqEmail)
        );
        if (alreadyExists) return prev;
        const updated = [newRequest, ...prev];
        try {
          localStorage.setItem('pending_users', JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });

      setAllStudents((prev) => {
        const alreadyExists = prev.some(
          (u) =>
            (reqId && (u._id === reqId || u.id === reqId)) ||
            (reqEmail && u.email && u.email.toLowerCase().trim() === reqEmail)
        );
        return alreadyExists ? prev : [newRequest, ...prev];
      });
    };

    socket.on('new_registration', handleNewRequest);
    socket.on('new_request', handleNewRequest);

    return () => {
      socket.off('new_registration', handleNewRequest);
      socket.off('new_request', handleNewRequest);
      socket.disconnect();
    };
  }, []);

  // إعادة التحميل عند تغيير التبويب ومزامنة فورية عند فتح تبويب طلبات التسجيل أو المستشار الذكي
  useEffect(() => {
    loadDashboardData();
    if (activeTab === 'pending') {
      fetchRegistrationRequests();
    }
    if (activeTab === 'kb') {
      fetchAdvisorPromptsLive();
    }
  }, [activeTab]);

  const loadDashboardData = async () => {
    const authHeaders = getAuthHeaders();
    const token = authHeaders.Authorization || 'None';

    const requestConfig = {
      headers: authHeaders,
      params: { _t: Date.now() },
    };

    console.log(`📡 [AdminDashboard] Fetching live data from: ${API_BASE}/admin/... with Token: ${token ? 'Attached' : 'None'}`);

    // 1. تحميل البيانات الحية من قاعدة بيانات MongoDB Atlas
    try {
      const [studentsRes, pendingRes, statsRes, annRes, kbRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/admin/students`, requestConfig),
        axios.get(`${API_BASE}/admin/pending`, requestConfig),
        axios.get(`${API_BASE}/admin/stats`, requestConfig),
        axios.get(`${API_BASE}/admin/announcements`, requestConfig),
        axios.get(`${API_BASE}/advisor-prompts`, requestConfig),
      ]);

      if (studentsRes.status === 'fulfilled') {
        console.log('✅ [AdminDashboard] studentsRes success:', studentsRes.value.data);
      } else {
        console.error('❌ [AdminDashboard] studentsRes failed:', studentsRes.reason);
      }

      if (pendingRes.status === 'fulfilled') {
        console.log('✅ [AdminDashboard] pendingRes success:', pendingRes.value.data);
      } else {
        console.error('❌ [AdminDashboard] pendingRes failed:', pendingRes.reason);
      }

      if (statsRes.status === 'fulfilled') {
        console.log('📊 [AdminDashboard] statsRes success:', statsRes.value.data);
      } else {
        console.warn('⚠️ [AdminDashboard] statsRes note:', statsRes.reason?.message);
      }

      if (kbRes.status === 'fulfilled') {
        const data = kbRes.value.data;
        const list = Array.isArray(data) ? data : (data?.prompts || data?.items || []);
        console.log(`🤖 [AdminDashboard] kbRes success: loaded ${list.length} prompts`);
        setKbItems(list);
      } else {
        console.error('❌ [AdminDashboard] kbRes failed:', kbRes.reason);
      }

      let all = [];
      let pendingList = [];

      if (studentsRes.status === 'fulfilled') {
        const val = studentsRes.value.data;
        all = (Array.isArray(val) ? val : (val?.students || val?.users || val?.data || [])).filter((s) => !isRootAdmin(s));
        setAllStudents(all);
      }

      if (pendingRes.status === 'fulfilled') {
        const val = pendingRes.value.data;
        pendingList = (Array.isArray(val) ? val : (val?.students || val?.users || val?.data || [])).filter((s) => !isRootAdmin(s));
      }

      // دمج السجلات الواردة من قاعدة البيانات مع الاحتفاظ بكافة الاستمارات
      const mergedMap = new Map();

      // إضافة السجلات العامة
      all.forEach((s) => {
        const key = (s._id || s.id || s.email || '').toString().toLowerCase();
        if (key) mergedMap.set(key, s);
      });

      // دمج أو تحديث بسجلات المعلقين الأحدث
      pendingList.forEach((s) => {
        const key = (s._id || s.id || s.email || '').toString().toLowerCase();
        if (key) mergedMap.set(key, s);
      });

      // دمج السجلات المحلية إذا كانت قاعدة البيانات لم تقم بإرجاعها بعد
      try {
        const localPending = JSON.parse(localStorage.getItem('pending_users') || '[]');
        localPending.forEach((lp) => {
          const key = (lp._id || lp.id || lp.email || '').toString().toLowerCase();
          if (key && !mergedMap.has(key)) {
            mergedMap.set(key, lp);
          }
        });
      } catch (e) {}

      const mergedList = Array.from(mergedMap.values());
      console.log(`📋 [AdminDashboard] Total merged student records count: ${mergedList.length}`);

      if (mergedList.length > 0) {
        // الطلاب المعلقون (Pending Registration Forms)
        const p = mergedList.filter(
          (s) =>
            !isRootAdmin(s) &&
            s.verificationStatus !== 'verified' &&
            s.verificationStatus !== 'approved' &&
            s.status !== 'approved' &&
            s.isApproved !== true &&
            s.verificationStatus !== 'rejected' &&
            s.status !== 'rejected'
        );

        // الطلاب المعتمدون (Approved)
        const a = mergedList.filter(
          (s) =>
            !isRootAdmin(s) &&
            (s.isApproved === true ||
              s.verificationStatus === 'verified' ||
              s.verificationStatus === 'approved' ||
              s.status === 'approved') &&
            s.verificationStatus !== 'rejected' &&
            s.status !== 'rejected'
        );

        // الحسابات المرفوضة (Rejected)
        const r = mergedList.filter(
          (s) => !isRootAdmin(s) && (s.verificationStatus === 'rejected' || s.status === 'rejected')
        );

        console.log(`📊 [AdminDashboard] Computed: Pending=${p.length}, Approved=${a.length}, Rejected=${r.length}`);

        // تحديث التخزين المحلي ليكون متطابقاً مع البيانات المحدثة
        try {
          localStorage.setItem('pending_users', JSON.stringify(p));
          localStorage.setItem('approved_users', JSON.stringify(a));
          localStorage.setItem('rejected_users', JSON.stringify(r));
        } catch (e) {}

        // دمج النتائج بأمان مع أي عناصر لحظية تم استلامها عبر Socket.IO
        setPendingUsers((prev) => {
          const map = new Map();
          p.forEach((item) => {
            const k = (item._id || item.id || item.email || '').toString().toLowerCase();
            if (k) map.set(k, item);
          });
          prev.forEach((item) => {
            const k = (item._id || item.id || item.email || '').toString().toLowerCase();
            if (k && !map.has(k)) {
              map.set(k, item);
            }
          });
          return Array.from(map.values());
        });

        setApprovedUsers(a);
        setRejectedUsers(r);
      } else {
        console.warn('⚠️ [AdminDashboard] Merged list is empty, falling back to localStorage');
        fallbackToLocalStorage();
      }

      if (annRes.status === 'fulfilled' && Array.isArray(annRes.value.data)) {
        setAnnouncements(annRes.value.data);
      }
    } catch (e) {
      console.error('❌ [AdminDashboard] Dashboard live sync error:', e);
      fallbackToLocalStorage();
    }
  };

  const fallbackToLocalStorage = () => {
    const pending = JSON.parse(localStorage.getItem('pending_users') || '[]');
    const approved = JSON.parse(localStorage.getItem('approved_users') || '[]');
    const rejected = JSON.parse(localStorage.getItem('rejected_users') || '[]');
    const admins = JSON.parse(localStorage.getItem('admin_users') || '[]');

    const approvedEmails = new Set(approved.map((ap) => ap.email?.toLowerCase()).filter(Boolean));
    const rejectedEmails = new Set(rejected.map((rp) => rp.email?.toLowerCase()).filter(Boolean));

    const cleanPending = pending.filter(
      (p) => !approvedEmails.has(p.email?.toLowerCase()) && !rejectedEmails.has(p.email?.toLowerCase())
    );

    const combinedApproved = [
      ...approved.filter((ap) => !rejectedEmails.has(ap.email?.toLowerCase())),
      ...admins.filter(
        (adm) =>
          !approved.some((ap) => ap.email?.toLowerCase() === adm.email?.toLowerCase()) &&
          !rejectedEmails.has(adm.email?.toLowerCase())
      ),
    ];

    setPendingUsers(cleanPending);
    setApprovedUsers(combinedApproved);
    setRejectedUsers(rejected);
  };

  // 1. قبول واعتماد طالب معلق أو إعادة قبول طالب مرفوض (Approve / Re-Approve)
  const handleApprove = async (student) => {
    const studentId = student._id || student.id;
    const studentEmail = (student.email || '').toLowerCase().trim();

    try {
      const res = await axios.patch(
        `${API_BASE}/admin/students/${studentId}/status`,
        { status: 'verified' },
        {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
            Expires: '0',
          },
        }
      );

      if (res.status === 200 || res.data?.success) {
        const approvedStudent = {
          ...student,
          verificationStatus: 'verified',
          status: 'approved',
          role: student.role || 'user',
        };

        const isMatch = (u) => {
          if (studentId && (u._id === studentId || u.id === studentId)) return true;
          if (studentEmail && u.email && u.email.toLowerCase().trim() === studentEmail) return true;
          return false;
        };

        setPendingUsers((prev) => prev.filter((u) => !isMatch(u)));
        setRejectedUsers((prev) => prev.filter((u) => !isMatch(u)));
        setApprovedUsers((prev) => [approvedStudent, ...prev.filter((u) => !isMatch(u))]);

        // تحديث التخزين المحلي بعد التأكد من نجاح الخادم
        try {
          const localPending = JSON.parse(localStorage.getItem('pending_users') || '[]');
          localStorage.setItem('pending_users', JSON.stringify(localPending.filter((u) => !isMatch(u))));

          const localRejected = JSON.parse(localStorage.getItem('rejected_users') || '[]');
          localStorage.setItem('rejected_users', JSON.stringify(localRejected.filter((u) => !isMatch(u))));

          const localApproved = JSON.parse(localStorage.getItem('approved_users') || '[]');
          localStorage.setItem('approved_users', JSON.stringify([approvedStudent, ...localApproved.filter((u) => !isMatch(u))]));
        } catch (e) {}
      } else {
        throw new Error(res.data?.message || 'تعذر اعتماد الحساب في الخادم');
      }
    } catch (e) {
      console.error('Approve failed:', e);
      alert('فشل اعتماد الطالب في قاعدة البيانات: ' + (e.response?.data?.message || e.message));
    }
  };

  // 2. رفض طلب طالب معلق أو حظر حساب طالب
  const handleReject = async (studentId, studentEmail) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في رفض هذا الطلب وحظر تسجيل الدخول؟')) return;

    try {
      const res = await axios.patch(
        `${API_BASE}/admin/students/${studentId}/status`,
        { status: 'rejected' },
        {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
            Expires: '0',
          },
        }
      );

      if (res.status === 200 || res.data?.success) {
        const isMatch = (u) => {
          if (studentId && (u._id === studentId || u.id === studentId)) return true;
          if (studentEmail && u.email && u.email.toLowerCase().trim() === studentEmail.toLowerCase().trim()) return true;
          return false;
        };

        const targetStudent =
          pendingUsers.find(isMatch) ||
          approvedUsers.find(isMatch) || { _id: studentId, id: studentId, email: studentEmail };

        const rejectedStudent = {
          ...targetStudent,
          verificationStatus: 'rejected',
          status: 'rejected',
        };

        setPendingUsers((prev) => prev.filter((u) => !isMatch(u)));
        setApprovedUsers((prev) => prev.filter((u) => !isMatch(u)));
        setRejectedUsers((prev) => [rejectedStudent, ...prev.filter((u) => !isMatch(u))]);

        try {
          const localPending = JSON.parse(localStorage.getItem('pending_users') || '[]');
          localStorage.setItem('pending_users', JSON.stringify(localPending.filter((u) => !isMatch(u))));

          const localApproved = JSON.parse(localStorage.getItem('approved_users') || '[]');
          localStorage.setItem('approved_users', JSON.stringify(localApproved.filter((u) => !isMatch(u))));

          const localRejected = JSON.parse(localStorage.getItem('rejected_users') || '[]');
          localStorage.setItem('rejected_users', JSON.stringify([rejectedStudent, ...localRejected.filter((u) => !isMatch(u))]));
        } catch (e) {}
      } else {
        throw new Error(res.data?.message || 'تعذر رفض الحساب في الخادم');
      }
    } catch (e) {
      console.error('Reject failed:', e);
      alert('فشل رفض الطالب في قاعدة البيانات: ' + (e.response?.data?.message || e.message));
    }
  };

  // حذف سجل طالب مرفوض نهائياً
  const handleDeleteRejected = async (studentId) => {
    if (!studentId) return;
    if (!window.confirm('هل أنت متأكد من حذف هذا السجل المرفوض نهائياً؟')) return;
    try {
      const res = await axios.delete(`${API_BASE}/admin/students/${studentId}`, {
        headers: getAuthHeaders(),
      });
      if (res.status === 200 || res.data?.success) {
        setRejectedUsers((prev) => prev.filter((u) => (u._id || u.id) !== studentId));
        try {
          const localRejected = JSON.parse(localStorage.getItem('rejected_users') || '[]');
          localStorage.setItem('rejected_users', JSON.stringify(localRejected.filter((u) => (u._id || u.id) !== studentId)));
        } catch (e) {}
      } else {
        throw new Error(res.data?.message || 'تعذر الحذف من الخادم');
      }
    } catch (e) {
      console.error('Delete rejected error:', e);
      const errMsg = e.response?.data?.message || e.message;
      alert('فشل حذف السجل من قاعدة البيانات: ' + errMsg);
    }
  };

  // 3. ترقية أو عزل الأدمن (Promote / Demote) مع التحديث الفوري
  const handleToggleAdminRole = async (targetUser) => {
    const userId = targetUser._id || targetUser.id;
    const isCurrentlyAdmin = targetUser.role === 'admin';
    const newRole = isCurrentlyAdmin ? 'user' : 'admin';

    const confirmMsg = isCurrentlyAdmin
      ? `هل تريد إزالة صلاحيات الأدمن عن: ${targetUser.fullName || targetUser.name}؟`
      : `هل تريد ترقية ${targetUser.fullName || targetUser.name} إلى رتبة أدمن (مدير الرابطة)؟`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await axios.patch(
        `${API_BASE}/admin/students/${userId}/role`,
        { role: newRole },
        {
          headers: getAuthHeaders(),
        }
      );

      if (res.status === 200 || res.data?.success) {
        setApprovedUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === userId ? { ...u, role: newRole } : u))
        );
        if (updateUserRole) {
          updateUserRole(userId, newRole);
        }
      } else {
        throw new Error(res.data?.message || 'تعذر تحديث الرتبة في الخادم');
      }
    } catch (e) {
      console.error('Role update error:', e);
      alert('فشل تحديث رتبة المستخدم في قاعدة البيانات: ' + (e.response?.data?.message || e.message));
    }
  };

  // 3.1 تفويض أو سحب صلاحية الأمانة المالية (صندوق سند)
  const handleToggleTreasuryRole = async (targetUser) => {
    const userId = targetUser._id || targetUser.id;
    const currentlyTreasury = Boolean(targetUser.isTreasuryAdmin);
    const confirmMsg = currentlyTreasury
      ? `هل تريد سحب صلاحية الأمانة المالية من: ${targetUser.fullName || targetUser.name}؟`
      : `هل تريد منح ${targetUser.fullName || targetUser.name} صلاحية الأمانة المالية (مراجعة إيصالات ومصروفات صندوق سند)؟`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await axios.patch(
        `${API_BASE}/admin/users/${userId}/treasury-role`,
        { isTreasuryAdmin: !currentlyTreasury },
        { headers: getAuthHeaders() }
      );
      if (res.status === 200 || res.data?.success) {
        const nextVal = Boolean(res.data?.isTreasuryAdmin ?? !currentlyTreasury);
        setApprovedUsers((prev) =>
          prev.map((u) => ((u._id || u.id) === userId ? { ...u, isTreasuryAdmin: nextVal } : u))
        );
      } else {
        throw new Error(res.data?.message || 'تعذر تحديث صلاحية الأمانة المالية');
      }
    } catch (e) {
      console.error('Treasury role update error:', e);
      alert('فشل تحديث صلاحية الأمانة المالية: ' + (e.response?.data?.message || e.message));
    }
  };

  // 4. حذف سجل طالب معتمد
  const handleDeleteApproved = async (userId) => {
    if (!userId) return;
    if (!window.confirm('هل أنت متأكد من إلغاء اعتماد هذا الحساب وحذفه نهائياً؟')) return;
    try {
      const res = await axios.delete(`${API_BASE}/admin/students/${userId}`, {
        headers: getAuthHeaders(),
      });
      if (res.status === 200 || res.data?.success) {
        setApprovedUsers((prev) => prev.filter((u) => (u._id || u.id) !== userId));
        try {
          const localApproved = JSON.parse(localStorage.getItem('approved_users') || '[]');
          localStorage.setItem('approved_users', JSON.stringify(localApproved.filter((u) => (u._id || u.id) !== userId)));
        } catch (e) {}
      } else {
        throw new Error(res.data?.message || 'تعذر الحذف من الخادم');
      }
    } catch (e) {
      console.error('Delete approved error:', e);
      const errMsg = e.response?.data?.message || e.message;
      alert('فشل حذف الحساب من قاعدة البيانات: ' + errMsg);
    }
  };

  // 5. تصدير ملف الـ CSV
  const handleExportCSV = () => {
    window.open(`${API_BASE}/admin/export`, '_blank');
  };

  // 6. اختيار المظهر وتطبيقه عالمياً بواسطة الأدمن
  const handleSelectTheme = (themeKey) => {
    switchTheme(themeKey, { persistGlobally: true });
    setThemeSuccessMsg(`تم تطبيق مظهر "${availableThemes[themeKey]?.name}" بنجاح على البوابة بالكامل لجميع المستخدمين وحفظه في قاعدة البيانات! ✨`);
    setTimeout(() => setThemeSuccessMsg(''), 4000);
  };

  // 6.1 حفظ وضع المناسبات والأعياد
  const handleSaveOccasion = async (modeKey) => {
    await switchOccasionMode(modeKey, customGreetingInput);
    setThemeSuccessMsg(`تم تفعيل مناسبة [${availableOccasions[modeKey]?.name || modeKey}] وحفظ المظهر والتنسيق عالمياً! 🌙✨`);
    setTimeout(() => setThemeSuccessMsg(''), 4000);
  };

  // 6.1.1 حفظ عبارة التهنئة المخصصة فقط
  const handleSaveGreetingPhrase = async () => {
    if (saveOccasionGreeting) {
      await saveOccasionGreeting(customGreetingInput);
    } else {
      await switchOccasionMode(occasionMode || 'none', customGreetingInput);
    }
    setThemeSuccessMsg('تم حفظ عبارة التهنئة المخصصة بنجاح في قاعدة البيانات وتعميمها على شريط المناسبات! ✍️✨');
    setTimeout(() => setThemeSuccessMsg(''), 4000);
  };

  // 6.2 إرسال وبث إشعار فوري لجميع الأجهزة والطلاب (Instant Web Push / Real-time Notification)
  const handleBroadcastNotification = async (e) => {
    e.preventDefault();
    if (!newNotif.title.trim() || !newNotif.message.trim() || isSendingNotif) return;

    try {
      setIsSendingNotif(true);
      setNotifErrorMsg('');
      setNotifSuccessMsg('');
      const res = await axios.post(
        `${API_BASE}/notifications`,
        {
          title: newNotif.title.trim(),
          message: newNotif.message.trim(),
          type: newNotif.type || 'general',
          link: newNotif.link || '/posts',
          sender: user?.fullName || user?.name || 'إدارة الرابطة (SSA-FS-CU)',
          senderRole: 'admin',
        },
        {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
            Expires: '0',
          },
        }
      );

      const created = res.data?.notification || (res.data?._id ? res.data : null);
      if (created) {
        setNotificationsList((prev) => [created, ...prev]);
        setNotifSuccessMsg('تم إرسال وبث الإشعار الفوري بنجاح لجميع الأجهزة والطلاب! 🔔🚀');
        setNewNotif({ title: '', message: '', type: 'general', link: '/posts' });

        // بث محلي لحظي لجميع النوافذ والتبويبات المفتوحة بالمتصفح
        try {
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const bc = new BroadcastChannel('ssa_realtime_notifications');
            bc.postMessage({ type: 'NEW_NOTIFICATION', notification: created });
            bc.close();
          }
        } catch (bcErr) {
          console.warn('BroadcastChannel note:', bcErr);
        }

        setTimeout(() => setNotifSuccessMsg(''), 4500);
      } else {
        throw new Error(res.data?.message || 'تعذر إرسال الإشعار');
      }
    } catch (err) {
      console.error('Broadcast notification error:', err);
      const errMsg = err.response?.data?.message || err.message || 'حدث خطأ في الخادم';
      setNotifErrorMsg(`فشل بث الإشعار: ${errMsg}`);
      setTimeout(() => setNotifErrorMsg(''), 5000);
    } finally {
      setIsSendingNotif(false);
    }
  };

  // 6.3 حذف إشعار
  const handleDeleteNotification = async (id) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذا الإشعار؟')) return;
    try {
      const res = await axios.delete(`${API_BASE}/notifications/${id}`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      });
      if (res.status === 200 || res.data?.success) {
        setNotificationsList((prev) => prev.filter((n) => (n._id || n.id) !== id));
      } else {
        throw new Error(res.data?.message || 'تعذر حذف الإشعار');
      }
    } catch (err) {
      console.error('Delete notif error:', err);
      alert('فشل حذف الإشعار من قاعدة البيانات.');
    }
  };

  // 7. إضافة إعلان لشريط الأخبار
  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    const content = (newAnnouncement.content || '').trim();
    if (!content) return;

    const title = (newAnnouncement.title || '').trim() || (content.length > 35 ? `${content.substring(0, 32)}...` : content);
    const payload = {
      title,
      content,
      category: 'general',
      isPinned: newAnnouncement.isPinned !== undefined ? newAnnouncement.isPinned : true,
    };

    try {
      const authHeaders = getAuthHeaders();
      const res = await axios.post(`${API_BASE}/admin/announcements`, payload, {
        headers: {
          ...authHeaders,
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      });
      const created = res.data?.announcement || (res.data?._id ? res.data : null);
      if (created) {
        setAnnouncements((prev) => [created, ...prev]);
        setNewAnnouncement({ title: '', content: '', isPinned: true });
      } else {
        throw new Error(res.data?.message || 'تعذر حفظ الإعلان');
      }
    } catch (err) {
      console.error('Add announcement error:', err);
      alert('فشل إضافة الإعلان في قاعدة البيانات: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الإعلان نهائياً؟')) return;
    try {
      const authHeaders = getAuthHeaders();
      const res = await axios.delete(`${API_BASE}/admin/announcements/${id}`, {
        headers: {
          ...authHeaders,
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      });
      if (res.status === 200 || res.data?.success) {
        setAnnouncements((prev) => prev.filter((a) => (a._id || a.id) !== id));
      } else {
        throw new Error(res.data?.message || 'تعذر حذف الإعلان');
      }
    } catch (e) {
      console.error('Delete announcement error:', e);
      alert('فشل حذف الإعلان من قاعدة البيانات: ' + (e.response?.data?.message || e.message));
    }
  };

  // تصفية نتائج البحث واستمارات التسجيل
  const allRegistrationsList = [
    ...pendingUsers,
    ...approvedUsers.filter((u) => !isRootAdmin(u)),
    ...rejectedUsers.filter((u) => !isRootAdmin(u)),
  ];

  const displayedRegistrations =
    registrationSubFilter === 'pending'
      ? pendingUsers
      : registrationSubFilter === 'approved'
      ? approvedUsers.filter((u) => !isRootAdmin(u))
      : allRegistrationsList;

  const filteredPending = displayedRegistrations.filter(
    (u) =>
      (u.fullName || u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.studentId || u.academicId || '').includes(searchTerm) ||
      (u.phone || u.whatsapp || '').includes(searchTerm) ||
      (u.cairoAddress || u.residence || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.department || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // حسابات التجزئة والتصفح لطلبات التسجيل (Pagination Calculations)
  useEffect(() => {
    setPendingPage(1);
  }, [searchTerm, registrationSubFilter, activeTab]);

  const totalPendingPages = Math.max(1, Math.ceil(filteredPending.length / pendingPerPage));
  const safePendingPage = Math.min(pendingPage, totalPendingPages);
  const pendingStartIdx = (safePendingPage - 1) * pendingPerPage;
  const paginatedPending = filteredPending.slice(pendingStartIdx, pendingStartIdx + pendingPerPage);

  const filteredApproved = approvedUsers.filter((u) => {
    if (approvedRoleFilter === 'admins' && u.role !== 'admin') return false;
    return (
      (u.fullName || u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.studentId || u.academicId || '').includes(searchTerm) ||
      (u.phone || u.whatsapp || '').includes(searchTerm) ||
      (u.cairoAddress || u.residence || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.department || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const filteredRejected = rejectedUsers.filter(
    (u) =>
      (u.fullName || u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.studentId || u.academicId || '').includes(searchTerm) ||
      (u.phone || u.whatsapp || '').includes(searchTerm) ||
      (u.cairoAddress || u.residence || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.department || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSaveKb = async (e) => {
    e.preventDefault();
    const qText = newKbQuestion.trim();
    const aText = newKbAnswer.trim();
    if (!qText) return;

    try {
      if (editingKbId) {
        const res = await axios.put(`${API_BASE}/advisor-prompts/${editingKbId}`, {
          question: qText,
          prompt: qText,
          answer: aText,
          category: newKbCategory,
          keywords: newKbKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        });
        const updated = (res.data?.prompt && typeof res.data.prompt === 'object') ? res.data.prompt : (res.data?._id ? res.data : (res.data?.item || null));
        if (updated) {
          setKbItems((prev) => prev.map((k) => ((k._id || k.id) === editingKbId ? updated : k)));
          window.dispatchEvent(new CustomEvent('advisor_prompts_updated'));
          setKbSuccessMsg('تم تحديث السؤال في قاعدة المعرفة بنجاح ✨');
        } else {
          throw new Error('فشل تحديث السؤال');
        }
      } else {
        const res = await axios.post(`${API_BASE}/advisor-prompts`, {
          question: qText,
          prompt: qText,
          answer: aText,
          category: newKbCategory,
          keywords: newKbKeywords.split(',').map((k) => k.trim()).filter(Boolean),
          isActive: true,
        });
        const created = (res.data?.prompt && typeof res.data.prompt === 'object') ? res.data.prompt : (res.data?._id ? res.data : (res.data?.item || null));
        if (created) {
          setKbItems((prev) => [created, ...prev]);
          window.dispatchEvent(new CustomEvent('advisor_prompts_updated'));
          setKbSuccessMsg('تمت إضافة السؤال بنجاح إلى المستشار الذكي 🤖');
        } else {
          throw new Error('فشل حفظ السؤال');
        }
      }

      setNewKbQuestion('');
      setNewKbAnswer('');
      setNewKbCategory('general');
      setNewKbKeywords('');
      setEditingKbId(null);
      setTimeout(() => setKbSuccessMsg(''), 4000);
    } catch (err) {
      console.error('KB save error:', err);
      alert(err.response?.data?.message || 'فشل حفظ السؤال في قاعدة البيانات، يرجى المحاولة مرة أخرى.');
    }
  };

  const handleToggleKb = async (id) => {
    try {
      const res = await axios.patch(`${API_BASE}/advisor-prompts/${id}/toggle`);
      const updated = (res.data?.prompt && typeof res.data.prompt === 'object') ? res.data.prompt : (res.data?._id ? res.data : (res.data?.item || null));
      if (updated) {
        setKbItems((prev) => prev.map((k) => ((k._id || k.id) === id ? updated : k)));
        window.dispatchEvent(new CustomEvent('advisor_prompts_updated'));
      }
    } catch (err) {
      console.error('KB toggle error:', err);
      alert('تعذر تغيير حالة تفعيل السؤال.');
    }
  };

  const handleDeleteKb = async (id) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذا الموضوع نهائياً من قاعدة المعرفة؟')) return;
    try {
      const res = await axios.delete(`${API_BASE}/advisor-prompts/${id}`);
      if (res.status === 200) {
        setKbItems((prev) => prev.filter((k) => (k._id || k.id) !== id));
        window.dispatchEvent(new CustomEvent('advisor_prompts_updated'));
      } else {
        throw new Error(res.data?.message || 'تعذر حذف السؤال');
      }
    } catch (err) {
      console.error('KB delete error:', err);
      alert(err.response?.data?.message || 'فشل حذف السؤال من قاعدة البيانات.');
    }
  };

  const handleEditKb = (item) => {
    setEditingKbId(item._id);
    setNewKbQuestion(item.question || item.prompt || '');
    setNewKbAnswer(item.answer || '');
    setNewKbCategory(item.category || 'general');
    setNewKbKeywords(Array.isArray(item.keywords) ? item.keywords.join(', ') : '');
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '30px auto', padding: '0 20px', paddingBottom: '70px', direction: 'rtl' }}>
      
      {/* هيدر لوحة الإدارة */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '44px', height: '44px', borderRadius: '12px',
              background: `linear-gradient(135deg, ${activeTheme.accent} 0%, #d97706 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b1622',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)'
            }}>
              <ShieldCheck size={26} />
            </div>
            <div>
              <h1 style={{ color: activeTheme.textMain, fontSize: '24px', fontWeight: '900', margin: 0 }}>
                لوحة الإدارة والسجل المركزي للأعضاء
              </h1>
              <p style={{ color: activeTheme.textMuted, fontSize: '13px', margin: '2px 0 0' }}>
                رابطة الطلاب السودانيين - كلية العلوم جامعة القاهرة (SSA-FS-CU)
              </p>
              {user && (user.receiptUrl || user.receiptImage) && (
                <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img
                    src={user.receiptUrl || user.receiptImage}
                    alt="إيصال العضوية"
                    style={{ height: '26px', width: '26px', objectFit: 'cover', borderRadius: '4px', border: `1px solid ${activeTheme.border}` }}
                  />
                  <span style={{ fontSize: '11px', color: activeTheme.accentLight }}>وثيقة العضوية موثقة</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* أزرار الإجراءات السريعة */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={handleExportCSV}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid #22c55e',
              color: '#22c55e',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.2)',
            }}
          >
            <Download size={16} />
            <span>تصدير السجل الكامل (CSV)</span>
          </button>
        </div>
      </div>

      {/* كروت الإحصائيات السريعة (KPIs) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={kpiCardStyle(activeTheme)}>
          <div style={{ color: activeTheme.textMuted, fontSize: '12px', fontWeight: 'bold' }}>طلبات قيد المراجعة</div>
          <div style={{ color: '#eab308', fontSize: '26px', fontWeight: '900', marginTop: '6px' }}>
            {pendingUsers.length}
          </div>
          <div style={{ fontSize: '11px', color: activeTheme.textMuted, marginTop: '4px' }}>تحتاج لتدقيق إثبات الهوية</div>
        </div>

        <div style={kpiCardStyle(activeTheme)}>
          <div style={{ color: activeTheme.textMuted, fontSize: '12px', fontWeight: 'bold' }}>الطلاب المعتمدون</div>
          <div style={{ color: '#22c55e', fontSize: '26px', fontWeight: '900', marginTop: '6px' }}>
            {approvedUsers.length}
          </div>
          <div style={{ fontSize: '11px', color: activeTheme.textMuted, marginTop: '4px' }}>حسابات موثقة بالرابطة</div>
        </div>

        <div style={kpiCardStyle(activeTheme)}>
          <div style={{ color: activeTheme.textMuted, fontSize: '12px', fontWeight: 'bold' }}>الحسابات المرفوضة</div>
          <div style={{ color: '#ef4444', fontSize: '26px', fontWeight: '900', marginTop: '6px' }}>
            {rejectedUsers.length}
          </div>
          <div style={{ fontSize: '11px', color: activeTheme.textMuted, marginTop: '4px' }}>محظورة من الدخول</div>
        </div>

        <div
          onClick={() => {
            setActiveTab('approved');
            setApprovedRoleFilter('admins');
          }}
          title="انقر لعرض قائمة الأدمنز فقط"
          style={{ ...kpiCardStyle(activeTheme), cursor: 'pointer' }}
        >
          <div style={{ color: activeTheme.textMuted, fontSize: '12px', fontWeight: 'bold' }}>أعضاء الإدارة (الأدمنز)</div>
          <div style={{ color: '#60a5fa', fontSize: '26px', fontWeight: '900', marginTop: '6px' }}>
            {approvedUsers.filter((u) => u.role === 'admin').length}
          </div>
          <div style={{ fontSize: '11px', color: activeTheme.textMuted, marginTop: '4px' }}>انقر لعرض قائمة الأدمنز</div>
        </div>
      </div>

      {/* شريط التبويبات والبحث */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        {/* أزرار التبويب */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('pending')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'pending' ? activeTheme.accent : activeTheme.border}`,
              background: activeTab === 'pending' ? activeTheme.primary : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'pending' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
            }}
          >
            <Clock size={16} />
            <span>طلبات التسجيل والاستبيان ({pendingUsers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('approved')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'approved' ? activeTheme.accent : activeTheme.border}`,
              background: activeTab === 'approved' ? activeTheme.primary : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'approved' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
            }}
          >
            <UserCheck size={16} />
            <span>سجل الأعضاء وإدارة الأدمن ({approvedUsers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('rejected')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'rejected' ? '#ef4444' : activeTheme.border}`,
              background: activeTab === 'rejected' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'rejected' ? '#ef4444' : activeTheme.textMuted,
            }}
          >
            <ShieldX size={16} />
            <span>الحسابات المرفوضة ({rejectedUsers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('kb')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'kb' ? activeTheme.accent : activeTheme.border}`,
              background: activeTab === 'kb' ? activeTheme.primary : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'kb' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
            }}
          >
            <Sparkles size={16} />
            <span>🤖 المستشار الأكاديمي (قاعدة المعرفة) ({kbItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('themes')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'themes' ? activeTheme.accent : activeTheme.border}`,
              background: activeTab === 'themes' ? activeTheme.primary : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'themes' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
            }}
          >
            <Palette size={16} />
            <span>إعدادات المظهر والثيمات (Admin Only)</span>
          </button>

          <button
            onClick={() => setActiveTab('announcements')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'announcements' ? activeTheme.accent : activeTheme.border}`,
              background: activeTab === 'announcements' ? activeTheme.primary : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'announcements' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
            }}
          >
            <Megaphone size={16} />
            <span>شريط الأخبار والإعلانات</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('notifications');
              axios.get(`${API_BASE}/notifications`).then(res => {
                if (res.data?.notifications) setNotificationsList(res.data.notifications);
              }).catch(() => {});
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 'bold',
              cursor: 'pointer',
              border: `1px solid ${activeTab === 'notifications' ? '#f59e0b' : activeTheme.border}`,
              background: activeTab === 'notifications' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(0, 0, 0, 0.25)',
              color: activeTab === 'notifications' ? '#fbbf24' : activeTheme.textMuted,
            }}
          >
            <BellRing size={16} />
            <span>بث الإشعارات الفورية (Push Notifications) 🔔</span>
          </button>
        </div>

        {/* حقل البحث */}
        {activeTab !== 'announcements' && activeTab !== 'themes' && activeTab !== 'notifications' && (
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '100%', minWidth: 'min(100%, 240px)' }}>
            <input
              type="text"
              placeholder="بحث بالاسم، البريد، الهاتف، السكن أو القيد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 38px 10px 14px',
                borderRadius: '10px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: `1px solid ${activeTheme.border}`,
                color: activeTheme.textMain,
                fontSize: '12px',
                outline: 'none',
                boxSizing: 'border-box',
                direction: 'rtl',
              }}
            />
            <Search
              size={16}
              color={activeTheme.textMuted}
              style={{ position: 'absolute', top: '50%', right: '12px', transform: 'translateY(-50%)' }}
            />
          </div>
        )}
      </div>

      {/* 5. تبويب إدارة قاعدة معرفة المستشار الأكاديمي الذكي (KB Management) */}
      {activeTab === 'kb' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* نموذج إضافة/تعديل سؤال بقاعدة المعرفة */}
          <div
            style={{
              background: activeTheme.bgCard,
              border: `1px solid ${activeTheme.border}`,
              borderRadius: '20px',
              padding: '24px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
            }}
          >
            <h3 style={{ color: activeTheme.textMain, fontSize: '17px', fontWeight: 'bold', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color={activeTheme.accentLight} />
              <span>{editingKbId ? 'تعديل موضوع بقاعدة معرفة المستشار الذكي' : 'إضافة سؤال وإجابة جديدة بقاعدة معرفة الذكاء الاصطناعي'}</span>
            </h3>
            <p style={{ color: activeTheme.textMuted, fontSize: '13px', margin: '0 0 20px' }}>
              المواضيع المدخلة هنا يتم اعتمادها فوراً كمصدر معتمد (Ground Truth) يجيب بها المستشار الأكاديمي الذكي على جميع استفسارات الطلاب.
            </p>

            {kbSuccessMsg && (
              <div style={{ background: 'rgba(34, 197, 94, 0.15)', border: '1px solid #22c55e', color: '#22c55e', padding: '12px', borderRadius: '10px', fontSize: '13px', fontWeight: 'bold', marginBottom: '16px' }}>
                {kbSuccessMsg}
              </div>
            )}

            <form onSubmit={handleSaveKb} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  السؤال / الاستفسار الأكاديمي المباشر *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: ما هي خطوات تجديد الإقامة الدراسية بمصر؟ / كيف يحسب الـ GPA؟"
                  value={newKbQuestion}
                  onChange={(e) => setNewKbQuestion(e.target.value)}
                  style={inputStyle(activeTheme)}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  الإجابة النموذجية المعتمدة من الإدارة *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="اكتب الإجابة المفصلة التي سيجيب بها المستشار الذكي على الطلاب..."
                  value={newKbAnswer}
                  onChange={(e) => setNewKbAnswer(e.target.value)}
                  style={inputStyle(activeTheme)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                    التصنيف / الفئة
                  </label>
                  <select
                    value={newKbCategory}
                    onChange={(e) => setNewKbCategory(e.target.value)}
                    style={inputStyle(activeTheme)}
                  >
                    <option value="academic">أكاديمي وكلية العلوم</option>
                    <option value="residency">إجراءات الإقامة والفيزا</option>
                    <option value="housing">السكن الطلابي بمصر</option>
                    <option value="registration">التسجيل والقيد</option>
                    <option value="general">عام وخدمات الرابطة</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                    الكلمات المفتاحية للبحث (مفصولة بفواصل)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: إقامة, للجوازات, العباسية, السكن"
                    value={newKbKeywords}
                    onChange={(e) => setNewKbKeywords(e.target.value)}
                    style={inputStyle(activeTheme)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="submit"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: `linear-gradient(135deg, ${activeTheme.accent} 0%, #d97706 100%)`,
                    color: '#0b1622',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    fontWeight: 'bold',
                    fontSize: '14px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 15px rgba(245, 158, 11, 0.35)',
                  }}
                >
                  <Plus size={16} />
                  <span>{editingKbId ? 'حفظ التعديلات' : 'إضافة إلى قاعدة المعرفة'}</span>
                </button>

                {editingKbId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingKbId(null);
                      setNewKbQuestion('');
                      setNewKbAnswer('');
                      setNewKbCategory('general');
                      setNewKbKeywords('');
                    }}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: `1px solid ${activeTheme.border}`,
                      color: activeTheme.textMuted,
                      padding: '12px 20px',
                      borderRadius: '12px',
                      fontWeight: 'bold',
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* قائمة الأسئلة المعرفة حالياً */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ color: activeTheme.textMain, fontSize: '16px', fontWeight: 'bold', margin: 0 }}>
              المواضيع والأسئلة النشطة بقاعدة المعرفة ({kbItems.length}):
            </h3>

            {kbItems.length === 0 ? (
              <div style={emptyCardStyle(activeTheme)}>
                <Sparkles size={40} color={activeTheme.accentLight} style={{ marginBottom: '12px' }} />
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>لا توجد أسئلة مخصصة في قاعدة المعرفة حتى الآن</div>
                <div style={{ fontSize: '13px', color: activeTheme.textMuted, marginTop: '4px' }}>
                  استخدم النموذج أعلاه لإضافة توجيهات وإجابات معتمدة للمستشار الذكي.
                </div>
              </div>
            ) : (
              kbItems.map((item) => (
                <div
                  key={item._id}
                  style={{
                    background: activeTheme.bgCard,
                    border: `1px solid ${item.isActive ? activeTheme.border : 'rgba(239, 68, 68, 0.3)'}`,
                    opacity: item.isActive ? 1 : 0.65,
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          background: item.isActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: item.isActive ? '#22c55e' : '#ef4444',
                          border: `1px solid ${item.isActive ? '#22c55e' : '#ef4444'}`,
                          fontSize: '11px',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontWeight: 'bold',
                        }}
                      >
                        {item.isActive ? 'مفعل للمستشار الذكي ✅' : 'معطل مؤقتاً ⚠️'}
                      </span>
                      <span style={{ fontSize: '11px', color: activeTheme.accentLight, fontWeight: 'bold' }}>
                        [{item.category || 'عام'}]
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleToggleKb(item._id)}
                        style={{
                          background: item.isActive ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                          color: item.isActive ? '#ef4444' : '#22c55e',
                          border: `1px solid ${item.isActive ? '#ef4444' : '#22c55e'}`,
                          padding: '5px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        {item.isActive ? 'تعطيل' : 'تفعيل'}
                      </button>

                      <button
                        onClick={() => handleEditKb(item)}
                        style={{
                          background: 'rgba(59, 130, 246, 0.15)',
                          color: '#60a5fa',
                          border: '1px solid #3b82f6',
                          padding: '5px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        تعديل
                      </button>

                      <button
                        onClick={() => handleDeleteKb(item._id)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.15)',
                          color: '#ef4444',
                          border: '1px solid #ef4444',
                          padding: '5px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ color: activeTheme.textMain, fontSize: '15px', fontWeight: 'bold', margin: '0 0 6px' }}>
                      السؤال: {item.question || item.prompt}
                    </h4>
                    <p style={{ color: activeTheme.textMuted, fontSize: '13px', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-line' }}>
                      {item.answer ? `الإجابة: ${item.answer}` : 'سؤال توجيهي سريع ومباشر للمستشار الذكي'}
                    </p>
                  </div>

                  {item.keywords && item.keywords.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', fontSize: '11px', color: activeTheme.accentLight }}>
                      <span>🔑 الكلمات المفتاحية:</span>
                      {item.keywords.map((kw, i) => (
                        <span key={i} style={{ background: 'rgba(255,255,255,0.06)', padding: '1px 6px', borderRadius: '4px' }}>
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 0. تبويب التحليلات والإحصائيات */}
      {activeTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* كروت المؤشرات الإجمالية */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px' }}>
            <div style={statCardStyle(activeTheme, activeTheme.accent)}>
              <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>إجمالي حسابات الطلاب المسجلة</div>
              <div style={{ fontSize: '26px', fontWeight: '900', color: activeTheme.textMain, margin: '6px 0' }}>
                {pendingUsers.length + approvedUsers.length + rejectedUsers.length}
              </div>
              <div style={{ fontSize: '11px', color: activeTheme.accentLight }}>سجل السيرفر والطلبات المركزية</div>
            </div>

            <div style={statCardStyle(activeTheme, '#22c55e')}>
              <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>الأعضاء المعتمدون ✅</div>
              <div style={{ fontSize: '26px', fontWeight: '900', color: '#22c55e', margin: '6px 0' }}>
                {approvedUsers.length}
              </div>
              <div style={{ fontSize: '11px', color: '#86efac' }}>حسابات نشطة ومفعلة بالكامل</div>
            </div>

            <div style={statCardStyle(activeTheme, '#f59e0b')}>
              <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>طلبات قيد المراجعة ⏳</div>
              <div style={{ fontSize: '26px', fontWeight: '900', color: '#f59e0b', margin: '6px 0' }}>
                {pendingUsers.length}
              </div>
              <div style={{ fontSize: '11px', color: '#fde047' }}>تتطلب تدقيق وثيقة الهوية</div>
            </div>

            <div style={statCardStyle(activeTheme, '#ef4444')}>
              <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>الحسابات المرفوضة ❌</div>
              <div style={{ fontSize: '26px', fontWeight: '900', color: '#ef4444', margin: '6px 0' }}>
                {rejectedUsers.length}
              </div>
              <div style={{ fontSize: '11px', color: '#fca5a5' }}>تم رفضها وتستلزم المراجعة</div>
            </div>
          </div>

          {/* توزيع الطلاب حسب المستويات والأقسام */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '20px' }}>
            
            {/* توزيع المستويات الدراسية */}
            <div style={{ background: activeTheme.bgCard, border: `1px solid ${activeTheme.border}`, borderRadius: '18px', padding: '24px' }}>
              <h3 style={{ color: activeTheme.accentLight, fontSize: '16px', fontWeight: 'bold', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <GraduationCap size={18} />
                <span>توزيع الطلاب حسب المستوى الأكاديمي</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { label: 'المستوى الأول (إعدادي علوم)', count: [...pendingUsers, ...approvedUsers].filter(s => (s.academicYear || s.academicLevel || '').includes('الأول')).length },
                  { label: 'المستوى الثاني', count: [...pendingUsers, ...approvedUsers].filter(s => (s.academicYear || s.academicLevel || '').includes('الثاني')).length },
                  { label: 'المستوى الثالث', count: [...pendingUsers, ...approvedUsers].filter(s => (s.academicYear || s.academicLevel || '').includes('الثالث')).length },
                  { label: 'المستوى الرابع (تخرج)', count: [...pendingUsers, ...approvedUsers].filter(s => (s.academicYear || s.academicLevel || '').includes('الرابع')).length },
                  { label: 'الدراسات العليا', count: [...pendingUsers, ...approvedUsers].filter(s => (s.academicYear || s.academicLevel || '').includes('عليا')).length },
                ].map((item, idx) => {
                  const total = pendingUsers.length + approvedUsers.length || 1;
                  const pct = Math.round((item.count / total) * 100) || 0;
                  return (
                    <div key={idx}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: activeTheme.textMain, fontWeight: 'bold' }}>{item.label}</span>
                        <span style={{ color: activeTheme.accentLight }}>{item.count} طالب ({pct}%)</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', borderRadius: '4px', background: 'rgba(0,0,0,0.3)', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: activeTheme.accent, borderRadius: '4px', transition: 'width 0.4s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* توزيع الأقسام والتخصصات */}
            <div style={{ background: activeTheme.bgCard, border: `1px solid ${activeTheme.border}`, borderRadius: '18px', padding: '24px' }}>
              <h3 style={{ color: activeTheme.accentLight, fontSize: '16px', fontWeight: 'bold', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PieChart size={18} />
                <span>توزيع الطلاب حسب القسم العلمي والتخصص</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { label: 'العلوم العامة', count: [...pendingUsers, ...approvedUsers].filter(s => (s.department || '').includes('العامة')).length },
                  { label: 'علوم الحاسب والمعلومات', count: [...pendingUsers, ...approvedUsers].filter(s => (s.department || '').includes('الحاسب')).length },
                  { label: 'الكيمياء والكيمياء الحيوية', count: [...pendingUsers, ...approvedUsers].filter(s => (s.department || '').includes('الكيمياء')).length },
                  { label: 'الفيزياء والبيوفيزياء', count: [...pendingUsers, ...approvedUsers].filter(s => (s.department || '').includes('الفيزياء')).length },
                  { label: 'أقسام النبات والحيوان والجيولوجيا', count: [...pendingUsers, ...approvedUsers].filter(s => (s.department || '').match(/النبات|الحيوان|الجيولوجيا/)).length },
                ].map((item, idx) => {
                  const total = pendingUsers.length + approvedUsers.length || 1;
                  const pct = Math.round((item.count / total) * 100) || 0;
                  return (
                    <div key={idx}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: activeTheme.textMain, fontWeight: 'bold' }}>{item.label}</span>
                        <span style={{ color: '#22c55e' }}>{item.count} طالب ({pct}%)</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', borderRadius: '4px', background: 'rgba(0,0,0,0.3)', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: '#22c55e', borderRadius: '4px', transition: 'width 0.4s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. تبويب طلبات التسجيل المعلقة واستبيان الهوية */}
      {activeTab === 'pending' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* فلتر العرض الفرعي للطلبات */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              background: activeTheme.bgCard,
              border: `1px solid ${activeTheme.border}`,
              padding: '12px 18px',
              borderRadius: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setRegistrationSubFilter('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  border: `1px solid ${registrationSubFilter === 'all' ? activeTheme.accent : activeTheme.border}`,
                  background: registrationSubFilter === 'all' ? activeTheme.primary : 'rgba(0,0,0,0.2)',
                  color: registrationSubFilter === 'all' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
                }}
              >
                جميع استمارات واستبيانات التسجيل ({allRegistrationsList.length})
              </button>

              <button
                onClick={() => setRegistrationSubFilter('pending')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  border: `1px solid ${registrationSubFilter === 'pending' ? '#eab308' : activeTheme.border}`,
                  background: registrationSubFilter === 'pending' ? 'rgba(234, 179, 8, 0.25)' : 'rgba(0,0,0,0.2)',
                  color: registrationSubFilter === 'pending' ? '#fde047' : activeTheme.textMuted,
                }}
              >
                الطلبات قيد المراجعة والتدقيق ({pendingUsers.length})
              </button>

              <button
                onClick={() => setRegistrationSubFilter('approved')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  border: `1px solid ${registrationSubFilter === 'approved' ? '#22c55e' : activeTheme.border}`,
                  background: registrationSubFilter === 'approved' ? 'rgba(34, 197, 94, 0.25)' : 'rgba(0,0,0,0.2)',
                  color: registrationSubFilter === 'approved' ? '#4ade80' : activeTheme.textMuted,
                }}
              >
                الطلاب المعتمدون ({approvedUsers.filter((u) => !isRootAdmin(u)).length})
              </button>
            </div>

            <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>
              إجمالي النتائج: <strong>{filteredPending.length}</strong> {filteredPending.length > 0 && `(الصفحة ${safePendingPage} من ${totalPendingPages})`}
            </div>
          </div>

          {filteredPending.length === 0 ? (
            <div style={emptyCardStyle(activeTheme)}>
              <Clock size={40} color={activeTheme.accentLight} style={{ marginBottom: '12px' }} />
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>لا توجد استمارات تسجيل مطابقة لخيارات العرض</div>
              <div style={{ fontSize: '13px', color: activeTheme.textMuted, marginTop: '4px' }}>
                يمكنك التبديل إلى "جميع استمارات واستبيانات التسجيل" أو مراجعة معايير البحث.
              </div>
            </div>
          ) : (
            paginatedPending.map((student) => {
              const isApproved =
                student.verificationStatus === 'verified' ||
                student.verificationStatus === 'approved' ||
                student.status === 'approved';
              const isRejected = student.verificationStatus === 'rejected' || student.status === 'rejected';
              const isPending = !isApproved && !isRejected;

              return (
                <div key={student._id || student.id} style={studentCardStyle(activeTheme)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    {/* رأس الكارت */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <h3 style={{ color: activeTheme.textMain, fontSize: '17px', fontWeight: '900', margin: 0 }}>
                          {student.fullName || student.name || 'طالب كلية العلوم'}
                        </h3>
                        {isPending && (
                          <span
                            style={{
                              background: 'rgba(234, 179, 8, 0.15)',
                              color: '#eab308',
                              border: '1px solid rgba(234, 179, 8, 0.4)',
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 'bold',
                            }}
                          >
                            قيد المراجعة والتدقيق ⏳
                          </span>
                        )}
                        {isApproved && (
                          <span
                            style={{
                              background: 'rgba(34, 197, 94, 0.15)',
                              color: '#22c55e',
                              border: '1px solid rgba(34, 197, 94, 0.4)',
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 'bold',
                            }}
                          >
                            معتمد وموثق بالسجل المركزي ✅
                          </span>
                        )}
                        {isRejected && (
                          <span
                            style={{
                              background: 'rgba(239, 68, 68, 0.15)',
                              color: '#ef4444',
                              border: '1px solid rgba(239, 68, 68, 0.4)',
                              fontSize: '11px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: 'bold',
                            }}
                          >
                            مرفوض ❌
                          </span>
                        )}
                      </div>

                      <div style={{ color: activeTheme.accentLight, fontSize: '13px', fontWeight: 'bold', marginTop: '4px' }}>
                        🏛️ {student.department || 'العلوم العامة'} • {student.academicLevel || student.academicYear || 'المستوى الأول'}
                      </div>
                    </div>

                    {/* أزرار القرار والمعاينة */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {(student.receiptUrl || student.receiptImage) && (
                        <button
                          onClick={() => setPreviewDoc(student.receiptUrl || student.receiptImage)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            border: '1px solid #10b981',
                            color: '#34d399',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={15} />
                          <span>معاينة إيصال السداد</span>
                        </button>
                      )}

                      {(student.idDocument || student.idCardUrl || student.passportOrNationalId) && (
                        <button
                          onClick={() => setPreviewDoc(student.idDocument || student.idCardUrl || student.passportOrNationalId)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'rgba(59, 130, 246, 0.15)',
                            border: '1px solid #3b82f6',
                            color: '#60a5fa',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={15} />
                          <span>معاينة إثبات الهوية</span>
                        </button>
                      )}

                      {!isApproved && (
                        <button
                          onClick={() => handleApprove(student)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#22c55e',
                            color: '#ffffff',
                            border: 'none',
                            padding: '9px 18px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
                          }}
                        >
                          <Check size={16} />
                          <span>قبول واعتماد الطالب</span>
                        </button>
                      )}

                      {!isRejected && (
                        <button
                          onClick={() => handleReject(student._id || student.id, student.email)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#ef4444',
                            padding: '9px 14px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={16} />
                          <span>رفض</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* تفاصيل الاستبيان الكاملة */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '12px',
                      marginTop: '16px',
                      padding: '14px',
                      borderRadius: '12px',
                      background: 'rgba(0,0,0,0.25)',
                      border: `1px solid ${activeTheme.border}`,
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <span style={{ color: activeTheme.textMuted }}>📧 البريد الإلكتروني: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.email}</strong>
                    </div>
                    <div>
                      <span style={{ color: activeTheme.textMuted }}>📱 هاتف التواصل: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.phone || 'غير محدد'}</strong>
                    </div>
                    <div>
                      <span style={{ color: activeTheme.textMuted }}>💬 رقم الواتساب: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.whatsapp || student.phone || 'غير محدد'}</strong>
                    </div>
                    <div>
                      <span style={{ color: activeTheme.textMuted }}>🎂 العمر: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.age ? `${student.age} سنة` : 'غير محدد'}</strong>
                    </div>
                    <div>
                      <span style={{ color: activeTheme.textMuted }}>🎓 الرقم الأكاديمي / القيد: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.studentId || student.academicId || 'غير محدد'}</strong>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ color: activeTheme.textMuted }}>📍 عنوان السكن بمصر: </span>
                      <strong style={{ color: activeTheme.textMain }}>{student.cairoAddress || student.residence || 'القاهرة، مصر'}</strong>
                    </div>
                    {(student.emergencyContactName || student.emergencyContact || student.emergencyContactPhone) && (
                      <div style={{ gridColumn: 'span 2', paddingTop: '6px', borderTop: `1px dashed ${activeTheme.border}` }}>
                        <span style={{ color: activeTheme.textMuted }}>🚨 جهة اتصال الطوارئ: </span>
                        <strong style={{ color: '#f87171' }}>
                          {student.emergencyContactName || student.emergencyContact || 'جهة اتصال'} ({student.emergencyContactRelation || 'صلة قرابة'}) - هاتف: {student.emergencyContactPhone || 'غير محدد'}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* عناصر وأزرار التصفح والتجزئة (Pagination Controls) */}
          {totalPendingPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                padding: '14px 18px',
                borderRadius: '12px',
                background: activeTheme.cardBg,
                border: `1px solid ${activeTheme.border}`,
                marginTop: '12px',
              }}
            >
              <div style={{ fontSize: '13px', color: activeTheme.textMuted, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>عرض</span>
                <select
                  value={pendingPerPage}
                  onChange={(e) => {
                    setPendingPerPage(Number(e.target.value));
                    setPendingPage(1);
                  }}
                  style={{
                    background: 'rgba(0,0,0,0.25)',
                    color: activeTheme.textMain,
                    border: `1px solid ${activeTheme.border}`,
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '12px',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value={5}>5 طلبات</option>
                  <option value={10}>10 طلبات</option>
                  <option value={20}>20 طلب</option>
                  <option value={50}>50 طلب</option>
                </select>
                <span>لكل صفحة (إجمالي: {filteredPending.length})</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  disabled={safePendingPage <= 1}
                  onClick={() => setPendingPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${activeTheme.border}`,
                    background: safePendingPage <= 1 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)',
                    color: safePendingPage <= 1 ? activeTheme.textMuted : activeTheme.textMain,
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: safePendingPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: safePendingPage <= 1 ? 0.5 : 1,
                  }}
                >
                  السابق
                </button>

                {Array.from({ length: totalPendingPages }, (_, i) => i + 1).map((pg) => {
                  if (
                    totalPendingPages > 7 &&
                    pg !== 1 &&
                    pg !== totalPendingPages &&
                    Math.abs(pg - safePendingPage) > 1
                  ) {
                    if (pg === 2 || pg === totalPendingPages - 1) {
                      return (
                        <span key={pg} style={{ color: activeTheme.textMuted, padding: '0 4px' }}>
                          ...
                        </span>
                      );
                    }
                    return null;
                  }

                  const isActive = pg === safePendingPage;
                  return (
                    <button
                      key={pg}
                      onClick={() => setPendingPage(pg)}
                      style={{
                        minWidth: '32px',
                        height: '32px',
                        padding: '0 8px',
                        borderRadius: '8px',
                        border: `1px solid ${isActive ? activeTheme.accent : activeTheme.border}`,
                        background: isActive ? activeTheme.primary : 'transparent',
                        color: isActive && !activeTheme.isDark ? '#0b1622' : '#ffffff',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      {pg}
                    </button>
                  );
                })}

                <button
                  disabled={safePendingPage >= totalPendingPages}
                  onClick={() => setPendingPage((p) => Math.min(totalPendingPages, p + 1))}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${activeTheme.border}`,
                    background: safePendingPage >= totalPendingPages ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)',
                    color: safePendingPage >= totalPendingPages ? activeTheme.textMuted : activeTheme.textMain,
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: safePendingPage >= totalPendingPages ? 'not-allowed' : 'pointer',
                    opacity: safePendingPage >= totalPendingPages ? 0.5 : 1,
                  }}
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. تبويب الطلاب المقبولين وإدارة الأدمن التفاعلية (WhatsApp Group Admin Logic) */}
      {activeTab === 'approved' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* فلتر عرض الكل أو الأدمنز فقط */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              background: activeTheme.bgCard,
              border: `1px solid ${activeTheme.border}`,
              padding: '12px 18px',
              borderRadius: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setApprovedRoleFilter('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  border: `1px solid ${approvedRoleFilter === 'all' ? activeTheme.accent : activeTheme.border}`,
                  background: approvedRoleFilter === 'all' ? activeTheme.primary : 'rgba(0,0,0,0.2)',
                  color: approvedRoleFilter === 'all' && !activeTheme.isDark ? '#0b1622' : '#ffffff',
                }}
              >
                جميع الأعضاء المعتمدين ({approvedUsers.length})
              </button>
              <button
                onClick={() => setApprovedRoleFilter('admins')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  border: `1px solid ${approvedRoleFilter === 'admins' ? '#60a5fa' : activeTheme.border}`,
                  background: approvedRoleFilter === 'admins' ? 'rgba(59, 130, 246, 0.25)' : 'rgba(0,0,0,0.2)',
                  color: approvedRoleFilter === 'admins' ? '#93c5fd' : activeTheme.textMuted,
                }}
              >
                الأدمنز فقط ({approvedUsers.filter((u) => u.role === 'admin').length})
              </button>
            </div>
            <div style={{ fontSize: '12px', color: activeTheme.textMuted }}>
              النتائج المعروضة: <strong>{filteredApproved.length}</strong>
            </div>
          </div>

          {filteredApproved.length === 0 ? (
            <div style={emptyCardStyle(activeTheme)}>
              <Users size={40} color={activeTheme.accentLight} style={{ marginBottom: '12px' }} />
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>لا يوجد طلاب مقبولون مطابقون للبحث</div>
            </div>
          ) : (
            filteredApproved.map((student) => {
              const isAdmin = student.role === 'admin';
              return (
                <div key={student._id || student.id} style={studentCardStyle(activeTheme)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    {/* بيانات العضو */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <h3 style={{ color: activeTheme.textMain, fontSize: '16px', fontWeight: '900', margin: 0 }}>
                          {student.fullName || student.name}
                        </h3>

                        {/* شارة الرتبة */}
                        {isAdmin ? (
                          <span style={{
                            background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2) 0%, rgba(217, 119, 6, 0.2) 100%)',
                            color: '#fbbf24',
                            border: '1px solid #f59e0b',
                            fontSize: '11px',
                            padding: '3px 10px',
                            borderRadius: '20px',
                            fontWeight: 'bold',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <ShieldCheck size={13} />
                            <span>أدمن / عضو إدارة</span>
                          </span>
                        ) : (
                          <span style={{
                            background: 'rgba(34, 197, 94, 0.15)',
                            color: '#22c55e',
                            border: '1px solid #22c55e',
                            fontSize: '11px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontWeight: 'bold'
                          }}>
                            طالب معتمد
                          </span>
                        )}
                        {student.isTreasuryAdmin && (
                          <span style={{
                            background: 'rgba(16, 185, 129, 0.18)',
                            color: '#34d399',
                            border: '1px solid #10b981',
                            fontSize: '11px',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontWeight: 'bold',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <Wallet size={12} />
                            <span>الأمانة المالية</span>
                          </span>
                        )}
                      </div>

                      <div style={{ color: activeTheme.textMuted, fontSize: '12px', display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '6px' }}>
                        <span>📧 {student.email}</span>
                        <span>📱 {student.phone}</span>
                        <span>🎓 قيد: {student.studentId}</span>
                        <span>🏛️ {student.department}</span>
                        <span>📍 {student.cairoAddress}</span>
                      </div>
                    </div>

                    {/* أزرار الإدارة وتعيين الأدمن */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {/* زر تفويض / سحب صلاحية الأمانة المالية */}
                      <button
                        onClick={() => handleToggleTreasuryRole(student)}
                        title={student.isTreasuryAdmin ? 'سحب صلاحية الأمانة المالية' : 'منح صلاحية الأمانة المالية'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: student.isTreasuryAdmin ? 'rgba(16, 185, 129, 0.18)' : 'rgba(56, 189, 248, 0.12)',
                          border: `1px solid ${student.isTreasuryAdmin ? '#10b981' : 'rgba(56, 189, 248, 0.4)'}`,
                          color: student.isTreasuryAdmin ? '#34d399' : '#38bdf8',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        <Wallet size={14} />
                        <span>{student.isTreasuryAdmin ? 'صلاحية الأمانة المالية ✓ (إلغاء)' : 'صلاحية الأمانة المالية'}</span>
                      </button>

                      {/* زر ترقية / عزل الأدمن التفاعلي */}
                      <button
                        onClick={() => handleToggleAdminRole(student)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: isAdmin ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          border: `1px solid ${isAdmin ? '#ef4444' : '#f59e0b'}`,
                          color: isAdmin ? '#f87171' : '#fbbf24',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {isAdmin ? (
                          <>
                            <ShieldX size={15} />
                            <span>إزالة الأدمن (تنزيل لعضو)</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={15} />
                            <span>تعيين كأدمن (منح الصلاحيات)</span>
                          </>
                        )}
                      </button>

                      {/* زر إلغاء الاعتماد والحذف */}
                      <button
                        onClick={() => handleReject(student._id || student.id, student.email)}
                        title="رفض الحساب وحظر الدخول"
                        style={{
                          background: 'rgba(239, 68, 68, 0.15)',
                          border: `1px solid rgba(239, 68, 68, 0.3)`,
                          color: '#ef4444',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                        }}
                      >
                        <X size={14} />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 3. تبويب الحسابات المرفوضة وإعادة القبول (Rejected Accounts & Re-Approval) */}
      {activeTab === 'rejected' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredRejected.length === 0 ? (
            <div style={emptyCardStyle(activeTheme)}>
              <ShieldX size={40} color="#ef4444" style={{ marginBottom: '12px' }} />
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>لا توجد حسابات مرفوضة حالياً</div>
              <div style={{ fontSize: '13px', color: activeTheme.textMuted, marginTop: '4px' }}>
                جميع الحسابات إما معتمدة بالسجل المركزي أو قيد المراجعة والتدقيق
              </div>
            </div>
          ) : (
            filteredRejected.map((student) => (
              <div
                key={student._id || student.id}
                style={{
                  ...studentCardStyle(activeTheme),
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  background: 'rgba(239, 68, 68, 0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  {/* رأس الكارت */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <h3 style={{ color: activeTheme.textMain, fontSize: '17px', fontWeight: '900', margin: 0 }}>
                        {student.fullName || student.name}
                      </h3>
                      <span style={{
                        background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444',
                        border: '1px solid rgba(239, 68, 68, 0.4)', fontSize: '11px',
                        padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold',
                        display: 'inline-flex', alignItems: 'center', gap: '4px'
                      }}>
                        <ShieldX size={12} />
                        <span>مرفوض ومحظور من الدخول</span>
                      </span>
                    </div>

                    <div style={{ color: activeTheme.textMuted, fontSize: '13px', fontWeight: 'bold', marginTop: '4px' }}>
                      🏛️ {student.department} • {student.academicLevel || student.academicYear}
                    </div>
                  </div>

                  {/* أزرار الإجراءات وإعادة القبول */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {(student.receiptUrl || student.receiptImage) && (
                      <button
                        onClick={() => setPreviewDoc(student.receiptUrl || student.receiptImage)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          border: '1px solid #10b981',
                          color: '#34d399',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        <Eye size={15} />
                        <span>معاينة إيصال السداد</span>
                      </button>
                    )}

                    {student.idDocument && (
                      <button
                        onClick={() => setPreviewDoc(student.idDocument)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(59, 130, 246, 0.15)',
                          border: '1px solid #3b82f6',
                          color: '#60a5fa',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        <Eye size={15} />
                        <span>معاينة إثبات الهوية</span>
                      </button>
                    )}

                    {/* زر إعادة القبول المباشر */}
                    <button
                      onClick={() => handleApprove(student)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '9px 18px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                      }}
                    >
                      <UserCheck size={16} />
                      <span>إعادة القبول (Re-Approve)</span>
                    </button>

                    <button
                      onClick={() => handleDeleteRejected(student._id || student.id)}
                      title="حذف السجل نهائياً"
                      style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${activeTheme.border}`,
                        color: activeTheme.textMuted,
                        padding: '8px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12px',
                      }}
                    >
                      <Trash2 size={15} />
                      <span>حذف نهائي</span>
                    </button>
                  </div>
                </div>

                {/* تفاصيل الاستبيان الكاملة */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                    marginTop: '16px',
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.25)',
                    border: `1px solid ${activeTheme.border}`,
                    fontSize: '12px',
                  }}
                >
                  <div>
                    <span style={{ color: activeTheme.textMuted }}>📧 البريد الإلكتروني: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.email}</strong>
                  </div>
                  <div>
                    <span style={{ color: activeTheme.textMuted }}>📱 هاتف التواصل: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.phone}</strong>
                  </div>
                  <div>
                    <span style={{ color: activeTheme.textMuted }}>💬 رقم الواتساب: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.whatsapp || student.phone}</strong>
                  </div>
                  <div>
                    <span style={{ color: activeTheme.textMuted }}>🎂 العمر: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.age ? `${student.age} سنة` : 'غير محدد'}</strong>
                  </div>
                  <div>
                    <span style={{ color: activeTheme.textMuted }}>🎓 الرقم الأكاديمي / القيد: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.studentId}</strong>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <span style={{ color: activeTheme.textMuted }}>📍 عنوان السكن بمصر: </span>
                    <strong style={{ color: activeTheme.textMain }}>{student.cairoAddress}</strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. تبويب إعدادات المظهر والثيمات المخصص للأدمن فقط (Theme & Color Customization) */}
      {activeTab === 'themes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* قسم إدارة المظهر الخاص بالمناسبات والأعياد (Seasonal Occasion Modes) */}
          <div style={studentCardStyle(activeTheme)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <Sparkles size={24} color="#f59e0b" />
              <div>
                <h3 style={{ color: activeTheme.textMain, fontSize: '18px', fontWeight: 'bold', margin: 0 }}>
                  المظهر الخاص بالمناسبات والأعياد الرسمية (Seasonal & Festive Modes) 🌙🎉
                </h3>
                <p style={{ color: activeTheme.textMuted, fontSize: '13px', margin: '4px 0 0' }}>
                  تحويل مظهر البوابة وإظهار زينة وشرائط التهنئة الخاصة بشهر رمضان المبارك، عيدي الفطر والأضحى، أو المناسبات الوطنية.
                </p>
              </div>
            </div>

            {/* شبكة خيارات المناسبات */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px', marginTop: '16px' }}>
              {[
                { id: 'ramadan', label: 'شهر رمضان المبارك', icon: '🌙', desc: 'زينة رمضانية ونفحات مباركة', color: '#f59e0b' },
                { id: 'eid-fitr', label: 'عيد الفطر المبارك', icon: '🎉', desc: 'بهجة العيد والتهاني المباركة', color: '#ec4899' },
                { id: 'eid-adha', label: 'عيد الأضحى المبارك', icon: '🐑', desc: 'تهاني الأضحى وفرحة العيد', color: '#10b981' },
                { id: 'sudan-national', label: 'المناسبات الوطنية', icon: '🇸🇩', desc: 'فخر واعتزاز بالوطن السوداني', color: '#38bdf8' },
                { id: 'none', label: 'الوضع الطبيعي', icon: '🏛️', desc: 'بدون مناسبة خاصة', color: '#94a3b8' },
              ].map((occ) => {
                const isSelected = occasionMode === occ.id;
                return (
                  <div
                    key={occ.id}
                    onClick={() => handleSaveOccasion(occ.id)}
                    style={{
                      background: isSelected ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                      border: `2px solid ${isSelected ? occ.color : activeTheme.border}`,
                      borderRadius: '14px',
                      padding: '16px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '28px', marginBottom: '6px' }}>{occ.icon}</div>
                    <div style={{ fontWeight: 'bold', fontSize: '14px', color: isSelected ? occ.color : activeTheme.textMain }}>
                      {occ.label}
                    </div>
                    <div style={{ fontSize: '11px', color: activeTheme.textMuted, marginTop: '4px' }}>
                      {occ.desc}
                    </div>
                    {isSelected && (
                      <div style={{ marginTop: '8px', fontSize: '11px', fontWeight: 'bold', color: occ.color, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={12} />
                        <span>مفعل حالياً</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* تخصيص عبارة التهنئة */}
            <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: `1px solid ${activeTheme.border}` }}>
              <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>
                ✍️ نص عبارة التهنئة المخصصة في شريط المناسبات (اختياري):
              </label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="مثال: رابطة الطلاب السودانيين تهنئكم بحلول الشهر الفضيل..."
                  value={customGreetingInput}
                  onChange={(e) => setCustomGreetingInput(e.target.value)}
                  style={{ ...inputStyle(activeTheme), flex: 1, minWidth: 'min(100%, 240px)' }}
                />
                <button
                  type="button"
                  onClick={handleSaveGreetingPhrase}
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#0b1622',
                    fontWeight: 'bold',
                    padding: '12px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '13px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  حفظ العبارة
                </button>
              </div>
            </div>
          </div>

          <div style={studentCardStyle(activeTheme)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <Palette size={24} color={activeTheme.accentLight} />
              <div>
                <h3 style={{ color: activeTheme.textMain, fontSize: '18px', fontWeight: 'bold', margin: 0 }}>
                  إدارة المظهر والألوان الرسمية للبوابة (Admin-Exclusive Theme Settings)
                </h3>
                <p style={{ color: activeTheme.textMuted, fontSize: '13px', margin: '4px 0 0' }}>
                  اختر مظهر وألوان المنصة؛ سيتم تطبيق التغيير فورياً على كافة صفحات البوابة لجميع الطلاب والزوار وحفظ التفضيل عالمياً.
                </p>
              </div>
            </div>

            {themeSuccessMsg && (
              <div
                style={{
                  background: 'rgba(34, 197, 94, 0.15)',
                  border: '1px solid #22c55e',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  color: '#22c55e',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  marginTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={18} />
                <span>{themeSuccessMsg}</span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px', marginTop: '20px' }}>
              {Object.values(availableThemes).map((preset) => {
                const isActive = currentThemeKey === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSelectTheme(preset.id)}
                    style={{
                      background: preset.bgCard,
                      border: `2px solid ${isActive ? preset.primary : preset.border}`,
                      borderRadius: '16px',
                      padding: '20px',
                      cursor: 'pointer',
                      position: 'relative',
                      boxShadow: isActive ? `0 10px 30px ${preset.primary}40` : '0 4px 15px rgba(0,0,0,0.15)',
                      transition: 'all 0.25s ease',
                      transform: isActive ? 'scale(1.02)' : 'none',
                    }}
                  >
                    {/* شارة النشاط */}
                    {isActive && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '12px',
                          left: '12px',
                          background: preset.primary,
                          color: preset.isDark ? '#ffffff' : '#0b1622',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Check size={13} />
                        <span>المظهر النشط حالياً</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '18px' }}>{preset.badge.split(' ')[0]}</span>
                      <div>
                        <h4 style={{ color: preset.textMain, fontSize: '15px', fontWeight: 'bold', margin: 0 }}>
                          {preset.name}
                        </h4>
                        <span style={{ color: preset.accentLight, fontSize: '11px', fontWeight: '600' }}>
                          {preset.tag}
                        </span>
                      </div>
                    </div>

                    {/* ألوان المظهر الدائرية */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '14px 0' }}>
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: preset.primary, border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} title="اللون الأساسي (Primary)" />
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: preset.secondary, border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} title="اللون الثانوي (Secondary)" />
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: preset.accent, border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} title="اللون المميز (Accent)" />
                      <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: preset.bgDark, border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} title="خلفية الصفحة (Background)" />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectTheme(preset.id);
                      }}
                      style={{
                        width: '100%',
                        padding: '9px',
                        borderRadius: '8px',
                        background: isActive ? preset.primary : 'rgba(255, 255, 255, 0.08)',
                        color: isActive && !preset.isDark ? '#0b1622' : '#ffffff',
                        border: `1px solid ${isActive ? preset.primary : preset.border}`,
                        fontSize: '12px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        marginTop: '10px',
                      }}
                    >
                      {isActive ? <Check size={14} /> : <Palette size={14} />}
                      <span>{isActive ? 'المظهر المفعل' : 'تطبيق هذا المظهر للبوابة'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. تبويب شريط الأخبار والإعلانات */}
      {activeTab === 'announcements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* فورم إضافة إعلان جديد */}
          <div style={studentCardStyle(activeTheme)}>
            <h3 style={{ color: activeTheme.textMain, fontSize: '16px', fontWeight: 'bold', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={18} color={activeTheme.accentLight} />
              <span>إضافة خبر أو تنويه لشريط الأخبار العاجلة المتحرك</span>
            </h3>

            <form onSubmit={handleAddAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  عنوان التنويه (اختياري)
                </label>
                <input
                  type="text"
                  placeholder="مثال: موعد تسليم تقارير المعامل..."
                  value={newAnnouncement.title}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                  style={inputStyle(activeTheme)}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  نص الإعلان الذي سيظهر في الشريط المتحرك *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="اكتب التنويه هنا..."
                  value={newAnnouncement.content}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                  style={inputStyle(activeTheme)}
                />
              </div>

              <button
                type="submit"
                style={{
                  alignSelf: 'flex-start',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: activeTheme.primary,
                  color: !activeTheme.isDark ? '#0b1622' : '#ffffff',
                  border: `1px solid ${activeTheme.accent}`,
                  padding: '10px 20px',
                  borderRadius: '10px',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                <Megaphone size={16} />
                <span>نشر في شريط الأخبار</span>
              </button>
            </form>
          </div>

          {/* قائمة الإعلانات الحالية */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ color: activeTheme.textMain, fontSize: '15px', fontWeight: 'bold', margin: '10px 0 0' }}>
              الإعلانات النشطة حالياً:
            </h3>

            {announcements.map((ann) => (
              <div
                key={ann._id || ann.id}
                style={{
                  background: activeTheme.bgCard,
                  border: `1px solid ${activeTheme.border}`,
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div>
                  {ann.title && <strong style={{ color: activeTheme.accentLight, display: 'block', marginBottom: '4px' }}>{ann.title}</strong>}
                  <p style={{ color: activeTheme.textMain, fontSize: '13px', margin: 0 }}>{ann.content}</p>
                </div>

                <button
                  onClick={() => handleDeleteAnnouncement(ann._id || ann.id)}
                  style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  حذف
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. تبويب بث الإشعارات الفورية (Push Notifications Hub) */}
      {activeTab === 'notifications' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* فورم إرسال إشعار فوري جديد */}
          <div style={studentCardStyle(activeTheme)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24' }}>
                <BellRing size={22} />
              </div>
              <div>
                <h3 style={{ color: activeTheme.textMain, fontSize: '17px', fontWeight: 'bold', margin: 0 }}>
                  مركز بث الإشعارات الفورية لجميع الطلاب والأجهزة (Push Notifications) 🔔🚀
                </h3>
                <p style={{ color: activeTheme.textMuted, fontSize: '12.5px', margin: '4px 0 0' }}>
                  أرسل إشعاراً عاجلاً أو تنبيهاً أكاديمياً أو دعوة لفعالية؛ سيصل الإشعار فورياً إلى أجهزة الطلاب عبر Web Push وSocket.IO وجرس التنبيهات.
                </p>
              </div>
            </div>

            {notifSuccessMsg && (
              <div
                style={{
                  background: 'rgba(34, 197, 94, 0.15)',
                  border: '1px solid #22c55e',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  color: '#22c55e',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={18} />
                <span>{notifSuccessMsg}</span>
              </div>
            )}

            {notifErrorMsg && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  color: '#ef4444',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={18} />
                <span>{notifErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleBroadcastNotification} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                    عنوان الإشعار *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: تنويه عاجل بخصوص جداول الامتحانات والمعامل..."
                    value={newNotif.title}
                    onChange={(e) => setNewNotif({ ...newNotif, title: e.target.value })}
                    style={inputStyle(activeTheme)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                    نوع وتصنيف الإشعار
                  </label>
                  <select
                    value={newNotif.type}
                    onChange={(e) => setNewNotif({ ...newNotif, type: e.target.value })}
                    style={inputStyle(activeTheme)}
                  >
                    <option value="urgent">🚨 عاجل ومهم جداً (Urgent)</option>
                    <option value="announcement">📢 إعلان وبيان رسمي (Announcement)</option>
                    <option value="academic">📚 تنبيه أكاديمي ومذكرات (Academic)</option>
                    <option value="event">📅 فعالية أو نشاط (Event)</option>
                    <option value="post">📝 منشور في الملتقى (Post)</option>
                    <option value="general">✨ إشعار عام (General)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  نص ورسالة الإشعار *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="اكتب الرسالة المفصلة التي ستظهر في إشعار الجهاز وصندوق التنبيهات..."
                  value={newNotif.message}
                  onChange={(e) => setNewNotif({ ...newNotif, message: e.target.value })}
                  style={{ ...inputStyle(activeTheme), resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: activeTheme.textMain, fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>
                  🔗 رابط التوجيه عند النقر على الإشعار (اختياري)
                </label>
                <select
                  value={newNotif.link}
                  onChange={(e) => setNewNotif({ ...newNotif, link: e.target.value })}
                  style={inputStyle(activeTheme)}
                >
                  <option value="/posts">الملتقى الأكاديمي والمنشورات (/posts)</option>
                  <option value="/academic">المكتبة الأكاديمية والملازم (/academic)</option>
                  <option value="/events">الفعاليات والأنشطة (/events)</option>
                  <option value="/sports">القطاع الرياضي والبطولات (/sports)</option>
                  <option value="/social">القطاع الاجتماعي والمبادرات (/social)</option>
                  <option value="/media">المركز الإعلامي والبيانات (/media)</option>
                  <option value="/sudan">بوابة سوداننا (/sudan)</option>
                  <option value="/story">قصة الموقع والمسيرة (/story)</option>
                  <option value="/">الصفحة الرئيسية (/)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="submit"
                  disabled={isSendingNotif}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: isSendingNotif ? 'rgba(245, 158, 11, 0.4)' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#0b1622',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    fontSize: '13.5px',
                    fontWeight: '900',
                    cursor: isSendingNotif ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 15px rgba(245, 158, 11, 0.35)',
                    opacity: isSendingNotif ? 0.7 : 1,
                  }}
                >
                  <Send size={16} />
                  <span>{isSendingNotif ? 'جاري البث اللحظي لجميع الأجهزة...' : 'إرسال وبث الإشعار الفوري لجميع الأجهزة 🚀'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* سجل الإشعارات المرسلة */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h4 style={{ color: activeTheme.textMain, fontSize: '15px', fontWeight: 'bold', margin: '10px 0 4px' }}>
              سجل الإشعارات المرسلة مؤخراً ({notificationsList.length})
            </h4>

            {notificationsList.length === 0 ? (
              <div style={emptyCardStyle(activeTheme)}>
                <Bell size={36} color={activeTheme.accentLight} style={{ marginBottom: '8px' }} />
                <p style={{ margin: 0 }}>لم يتم إرسال أي إشعارات حتى الآن.</p>
              </div>
            ) : (
              notificationsList.map((notif) => (
                <div
                  key={notif._id || Math.random()}
                  style={{
                    background: activeTheme.bgCard,
                    border: `1px solid ${activeTheme.border}`,
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 'bold',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          backgroundColor:
                            notif.type === 'urgent'
                              ? 'rgba(239, 68, 68, 0.2)'
                              : notif.type === 'academic'
                              ? 'rgba(16, 185, 129, 0.2)'
                              : 'rgba(245, 158, 11, 0.2)',
                          color:
                            notif.type === 'urgent'
                              ? '#f87171'
                              : notif.type === 'academic'
                              ? '#34d399'
                              : '#fbbf24',
                        }}
                      >
                        {notif.type}
                      </span>
                      <strong style={{ color: activeTheme.textMain, fontSize: '14px' }}>{notif.title}</strong>
                    </div>
                    <p style={{ color: activeTheme.textMuted, fontSize: '13px', margin: '4px 0 6px', lineHeight: '1.5' }}>
                      {notif.message}
                    </p>
                    <div style={{ fontSize: '11px', color: activeTheme.textMuted }}>
                      <span>بواسطة: {notif.sender || 'الإدارة'}</span> • <span>التاريخ: {notif.createdAt ? new Date(notif.createdAt).toLocaleDateString('ar-EG') : ''}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteNotification(notif._id)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    حذف
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* نافذة معاينة وثيقة الهوية (Modal) */}
      {previewDoc && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: activeTheme.bgCard,
              border: `1px solid ${activeTheme.border}`,
              borderRadius: '20px',
              maxWidth: '800px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              position: 'relative',
              boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${activeTheme.border}`, paddingBottom: '12px' }}>
              <h3 style={{ color: activeTheme.textMain, fontSize: '18px', fontWeight: 'bold', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={20} color={activeTheme.accentLight} />
                <span>معاينة وثيقة إثبات الهوية (جواز السفر / البطاقة)</span>
              </h3>
              <button
                onClick={() => setPreviewDoc(null)}
                style={{ background: 'transparent', border: 'none', color: activeTheme.textMuted, cursor: 'pointer' }}
              >
                <X size={22} />
              </button>
            </div>

            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              {previewDoc.startsWith('data:image') || previewDoc.startsWith('http') ? (
                <img
                  src={previewDoc}
                  alt="وثيقة الهوية"
                  style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '12px', border: `1px solid ${activeTheme.border}` }}
                />
              ) : (
                <div style={{ padding: '30px', color: activeTheme.textMain }}>
                  <FileText size={48} color={activeTheme.accentLight} style={{ marginBottom: '12px' }} />
                  <p>الملف المرفق هو مستند PDF أو مستند نصي.</p>
                  <a
                    href={previewDoc}
                    download="student_id_document"
                    style={{
                      display: 'inline-block',
                      background: activeTheme.primary,
                      color: !activeTheme.isDark ? '#0b1622' : '#ffffff',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontWeight: 'bold',
                      fontSize: '13px',
                      marginTop: '10px',
                    }}
                  >
                    تنزيل المستند لفتحه
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const kpiCardStyle = (theme) => ({
  background: theme.bgCard,
  border: `1px solid ${theme.border}`,
  borderRadius: '16px',
  padding: '20px',
  boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
});

const studentCardStyle = (theme) => ({
  background: theme.bgCard,
  border: `1px solid ${theme.border}`,
  borderRadius: '16px',
  padding: '20px',
  boxShadow: '0 6px 18px rgba(0,0,0,0.25)',
});

const emptyCardStyle = (theme) => ({
  background: theme.bgCard,
  border: `1px solid ${theme.border}`,
  borderRadius: '16px',
  padding: '50px 20px',
  textAlign: 'center',
  color: theme.textMain,
});

const inputStyle = (theme) => ({
  width: '100%',
  padding: '10px 14px',
  borderRadius: '10px',
  background: 'rgba(0, 0, 0, 0.3)',
  border: `1px solid ${theme.border}`,
  color: theme.textMain,
  outline: 'none',
  fontSize: '13px',
  boxSizing: 'border-box',
  direction: 'rtl',
});

const statCardStyle = (theme, accentColor) => ({
  background: theme.bgCard,
  border: `1px solid ${accentColor || theme.border}`,
  borderRadius: '16px',
  padding: '18px 20px',
  boxShadow: '0 8px 20px rgba(0, 0, 0, 0.25)',
});
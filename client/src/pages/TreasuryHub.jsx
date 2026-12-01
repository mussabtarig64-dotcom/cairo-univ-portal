import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config/api';
import {
  Wallet, TrendingUp, TrendingDown, Scale, Copy, Check, Upload,
  X, ChevronDown, Search, Eye, CheckCircle, XCircle, PlusCircle,
  Loader2, AlertTriangle, FileText, MessageCircle, ExternalLink,
  RefreshCw, ShieldCheck, Clock, Ban, Banknote, Trash2, Edit3
} from 'lucide-react';

// ─── Utility helpers ────────────────────────────────────────────────────────
function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function formatCurrency(n) {
  return (Number(n) || 0).toLocaleString('ar-EG') + ' ج.م';
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getStoredToken() {
  try {
    return (
      localStorage.getItem('token') ||
      localStorage.getItem('ssa_token') ||
      (localStorage.getItem('currentUser')
        ? JSON.parse(localStorage.getItem('currentUser') || '{}').token
        : '') ||
      ''
    );
  } catch {
    return '';
  }
}

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.headers['x-auth-token'] = token;
  }
  return config;
});

// ─── CopyButton ──────────────────────────────────────────────────────────────
function CopyButton({ value, label = 'نسخ' }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={copy}
      title={`نسخ ${value}`}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '5px',
        padding: '5px 12px', borderRadius: '8px', fontSize: '12px',
        fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s',
        background: copied ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.15)',
        border: `1px solid ${copied ? '#10b981' : 'rgba(245,158,11,0.4)'}`,
        color: copied ? '#34d399' : '#fbbf24',
        whiteSpace: 'nowrap',
        minWidth: '72px',
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'تم النسخ ✓' : label}
    </button>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    approved: { label: 'تم الدفع ✓', bg: 'rgba(16,185,129,0.15)', border: '#10b981', color: '#34d399' },
    pending:  { label: 'قيد المراجعة ⏳', bg: 'rgba(245,158,11,0.15)', border: '#f59e0b', color: '#fbbf24' },
    rejected: { label: 'مرفوض', bg: 'rgba(239,68,68,0.12)', border: '#ef4444', color: '#f87171' },
    unpaid:   { label: 'لم يدفع', bg: 'rgba(100,116,139,0.15)', border: '#475569', color: '#94a3b8' },
  };
  const s = map[status] || map.unpaid;
  return (
    <span style={{
      padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
      background: s.bg, border: `1px solid ${s.border}`, color: s.color,
    }}>
      {s.label}
    </span>
  );
}

// ─── Category Badge ───────────────────────────────────────────────────────────
function CategoryBadge({ category }) {
  const map = {
    'مرض':          { bg: 'rgba(239,68,68,0.15)', color: '#f87171', border: '#ef4444' },
    'وفاة':         { bg: 'rgba(100,116,139,0.2)', color: '#94a3b8', border: '#475569' },
    'ظروف طارئة':  { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: '#f59e0b' },
    'مناسبات':      { bg: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '#8b5cf6' },
    'أخرى':         { bg: 'rgba(56,189,248,0.12)', color: '#38bdf8', border: '#38bdf8' },
  };
  const s = map[category] || map['أخرى'];
  return (
    <span style={{
      padding: '2px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold',
      background: s.bg, border: `1px solid ${s.border}`, color: s.color,
    }}>
      {category || 'أخرى'}
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, accent, subtitle }) {
  return (
    <div style={{
      background: 'rgba(15,23,42,0.85)', border: `1px solid ${accent}33`,
      borderRadius: '18px', padding: '22px 24px', flex: 1, minWidth: '200px',
      boxShadow: `0 0 24px ${accent}18`, position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 0, right: 0, width: '80px', height: '80px',
        background: `radial-gradient(circle at top right, ${accent}22, transparent 70%)` }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{ width: '42px', height: '42px', borderRadius: '12px', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          background: `${accent}22`, border: `1px solid ${accent}44`, color: accent }}>
          <Icon size={20} />
        </div>
        <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: '600' }}>{label}</span>
      </div>
      <div style={{ fontSize: '28px', fontWeight: 'bold', color: accent, lineHeight: 1 }}>{value}</div>
      {subtitle && <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>{subtitle}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const DEFAULT_TREASURY_SETTINGS = {
  vodafoneCash: { number: '01091152952', holderName: 'باسم ثابت' },
  instapay: { number: '01141110684', holderName: 'باسم زكريا' },
  bankak: { number: '3686347', holderName: 'باسم زكريا آدم' },
  whatsapp: { number: '01141110684', holderName: 'واتساب إرسال الإشعار' },
  weeklyAmount: 20,
};

function formatWaLink(num) {
  const digits = String(num || '').replace(/\D/g, '');
  if (!digits) return 'https://wa.me/201141110684';
  if (digits.startsWith('01') && digits.length === 11) return `https://wa.me/20${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

export default function TreasuryHub() {
  const { isAdmin, user } = useAuth();
  const canManageTreasury = Boolean(isAdmin || user?.isTreasuryAdmin);

  // ── State ────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('overview');   // overview | board | admin | expenses
  const [summary, setSummary] = useState(null);
  const [weekData, setWeekData] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [pendingContribs, setPendingContribs] = useState([]);
  const [myContribs, setMyContribs] = useState([]);
  const [myTotalPaid, setMyTotalPaid] = useState(0);

  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingWeek, setLoadingWeek] = useState(false);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [selectedWeek, setSelectedWeek] = useState(getISOWeekKey());
  const [boardFilter, setBoardFilter] = useState('all');   // all | approved | pending | unpaid
  const [boardSearch, setBoardSearch] = useState('');

  // Submit payment modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitForm, setSubmitForm] = useState({ weekLabel: getISOWeekKey(), amount: '20', paymentMethod: 'فودافون كاش' });
  const [submitFile, setSubmitFile] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');

  // Add expense modal (admin)
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ title: '', category: 'أخرى', amount: '', description: '' });
  const [expenseFile, setExpenseFile] = useState(null);
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseMsg, setExpenseMsg] = useState('');

  // Receipt lightbox
  const [lightboxUrl, setLightboxUrl] = useState(null);

  // Reject reason modal
  const [rejectModal, setRejectModal] = useState(null); // { contribId, reason }

  // Reset treasury modal (Main Admin only)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Editable payment account settings
  const [settings, setSettings] = useState(DEFAULT_TREASURY_SETTINGS);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsForm, setSettingsForm] = useState(DEFAULT_TREASURY_SETTINGS);
  const [settingsLoading, setSettingsLoading] = useState(false);

  // General feedback
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);

  function showToast(msg) {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 3500);
  }

  // ── Data fetchers ──────────────────────────────────────────────────────────
  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const { data: d } = await api.get('/treasury/summary');
      if (d?.success) setSummary(d.data);
    } catch { /* silent */ } finally { setLoadingSummary(false); }
  }, []);

  const fetchWeekData = useCallback(async (week) => {
    setLoadingWeek(true);
    try {
      const { data: d } = await api.get('/treasury/weeks', { params: { week } });
      if (d?.success) setWeekData(d.data);
    } catch { /* silent */ } finally { setLoadingWeek(false); }
  }, []);

  const fetchExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const { data: d } = await api.get('/treasury/expenses');
      if (d?.success) setExpenses(d.data);
    } catch { /* silent */ } finally { setLoadingExpenses(false); }
  }, []);

  const fetchPendingContribs = useCallback(async () => {
    if (!canManageTreasury) return;
    setLoadingAdmin(true);
    try {
      const { data: d } = await api.get('/treasury/contributions', { params: { status: 'pending' } });
      if (d?.success) setPendingContribs(d.data);
    } catch { /* silent */ } finally { setLoadingAdmin(false); }
  }, [canManageTreasury]);

  const fetchMyContribs = useCallback(async () => {
    if (!user) return;
    try {
      const { data: d } = await api.get('/treasury/my-contributions');
      if (d?.success) { setMyContribs(d.data); setMyTotalPaid(d.totalPaid || 0); }
    } catch { /* silent */ }
  }, [user]);

  const fetchSettings = useCallback(async () => {
    try {
      const { data: d } = await api.get('/treasury/settings');
      if (d?.success && d.data) {
        setSettings(d.data);
        setSettingsForm(d.data);
        if (d.data.weeklyAmount) {
          setSubmitForm((prev) => ({ ...prev, amount: String(d.data.weeklyAmount) }));
        }
      }
    } catch { /* fallback to DEFAULT_TREASURY_SETTINGS */ }
  }, []);

  useEffect(() => {
    fetchSettings();
    fetchSummary();
    fetchExpenses();
    if (user) fetchMyContribs();
    if (canManageTreasury) fetchPendingContribs();
  }, [fetchSettings, fetchSummary, fetchExpenses, fetchMyContribs, fetchPendingContribs, canManageTreasury, user]);

  useEffect(() => { fetchWeekData(selectedWeek); }, [selectedWeek, fetchWeekData]);

  // ── Submit Payment ──────────────────────────────────────────────────────────
  async function handleSubmitPayment(e) {
    e.preventDefault();
    if (!submitForm.weekLabel || !submitForm.paymentMethod) {
      setSubmitMsg('يرجى تحديد الأسبوع وطريقة الدفع.');
      return;
    }
    setSubmitLoading(true);
    setSubmitMsg('');
    try {
      const fd = new FormData();
      fd.append('weekLabel', submitForm.weekLabel);
      fd.append('amount', submitForm.amount || '20');
      fd.append('paymentMethod', submitForm.paymentMethod);
      if (submitFile) fd.append('receipt', submitFile);

      const { data: d } = await api.post('/treasury/contributions', fd);
      if (d?.success) {
        setSubmitMsg('✅ ' + d.message);
        setShowSubmitModal(false);
        setSubmitFile(null);
        await Promise.all([
          fetchSummary(),
          fetchMyContribs(),
          fetchWeekData(selectedWeek),
          canManageTreasury ? fetchPendingContribs() : Promise.resolve(),
        ]);
        showToast('تم إرسال الإيصال بنجاح وهو قيد المراجعة.');
      } else {
        setSubmitMsg('⚠️ ' + (d?.message || 'حدث خطأ.'));
      }
    } catch (err) {
      const errMsg = err?.response?.data?.message || err?.message || 'تعذّر الاتصال بالخادم.';
      setSubmitMsg('⚠️ ' + errMsg);
    }
    finally { setSubmitLoading(false); }
  }

  // ── Admin: Review contribution ───────────────────────────────────────────────
  async function handleReview(id, action, reason = '') {
    try {
      const { data: d } = await api.patch(`/treasury/contributions/${id}/review`, {
        action,
        rejectionReason: reason,
      });
      if (d?.success) {
        showToast(d.message);
        await Promise.all([
          fetchSummary(),
          fetchWeekData(selectedWeek),
          fetchMyContribs(),
          fetchPendingContribs(),
        ]);
      } else {
        showToast('⚠️ ' + (d?.message || 'حدث خطأ.'));
      }
    } catch (err) {
      showToast('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال.'));
    }
  }

  // ── Admin: Add Expense ────────────────────────────────────────────────────────
  async function handleAddExpense(e) {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) {
      setExpenseMsg('العنوان والمبلغ مطلوبان.');
      return;
    }
    setExpenseLoading(true);
    setExpenseMsg('');
    try {
      const fd = new FormData();
      Object.entries(expenseForm).forEach(([k, v]) => fd.append(k, v));
      if (expenseFile) fd.append('receipt', expenseFile);

      const { data: d } = await api.post('/treasury/expenses', fd);
      if (d?.success) {
        setShowExpenseModal(false);
        setExpenseForm({ title: '', category: 'أخرى', amount: '', description: '' });
        setExpenseFile(null);
        fetchExpenses();
        fetchSummary();
        showToast('تم تسجيل المصروف وخصمه من الخزينة.');
      } else {
        setExpenseMsg('⚠️ ' + (d?.message || 'حدث خطأ.'));
      }
    } catch (err) {
      setExpenseMsg('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال.'));
    }
    finally { setExpenseLoading(false); }
  }

  // ── Admin: Delete Expense ────────────────────────────────────────────────────
  async function handleDeleteExpense(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذا المصروف؟')) return;
    try {
      const { data: d } = await api.delete(`/treasury/expenses/${id}`);
      if (d?.success) { fetchExpenses(); fetchSummary(); showToast('تم حذف المصروف.'); }
      else showToast('⚠️ ' + (d?.message || 'حدث خطأ.'));
    } catch (err) {
      showToast('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال.'));
    }
  }

  // ── Admin / Treasury Admin: Delete Single Contribution ───────────────────────
  async function handleDeleteContribution(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذا الإيصال نهائياً؟ سيتم إعادة احتساب الإجمالي تلقائياً.')) return;
    try {
      const { data: d } = await api.delete(`/treasury/contributions/${id}`);
      if (d?.success) {
        showToast(d.message || 'تم حذف الإيصال.');
        await Promise.all([
          fetchSummary(),
          fetchWeekData(selectedWeek),
          fetchMyContribs(),
          fetchPendingContribs(),
        ]);
      } else {
        showToast('⚠️ ' + (d?.message || 'حدث خطأ.'));
      }
    } catch (err) {
      showToast('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال.'));
    }
  }

  // ── Super Admin ONLY: Reset All Treasury Test Data ───────────────────────────
  async function handleResetTreasury(e) {
    e.preventDefault();
    if (resetConfirmText.trim() !== 'تصفير') return;
    setResetLoading(true);
    try {
      const { data: d } = await api.delete('/treasury/reset');
      if (d?.success) {
        setShowResetModal(false);
        setResetConfirmText('');
        showToast(d.message || 'تم تصفير بيانات الخزينة بالكامل.');
        await Promise.all([
          fetchSummary(),
          fetchWeekData(selectedWeek),
          fetchExpenses(),
          fetchMyContribs(),
          fetchPendingContribs(),
        ]);
      } else {
        showToast('⚠️ ' + (d?.message || 'حدث خطأ.'));
      }
    } catch (err) {
      showToast('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال.'));
    } finally {
      setResetLoading(false);
    }
  }

  // ── Admin / Treasury Admin: Save Payment Accounts Settings ───────────────────
  async function handleSaveSettings(e) {
    e.preventDefault();
    setSettingsLoading(true);
    try {
      const { data: d } = await api.put('/treasury/settings', {
        vodafoneCash: settingsForm.vodafoneCash,
        instapay: settingsForm.instapay,
        bankak: settingsForm.bankak,
        whatsapp: settingsForm.whatsapp,
        weeklyAmount: Number(settingsForm.weeklyAmount) || 20,
      });
      if (d?.success && d.data) {
        setSettings(d.data);
        setSettingsForm(d.data);
        setShowSettingsModal(false);
        showToast(d.message || 'تم تحديث أرقام الحسابات بنجاح.');
      } else {
        showToast('⚠️ ' + (d?.message || 'حدث خطأ أثناء الحفظ.'));
      }
    } catch (err) {
      showToast('⚠️ ' + (err?.response?.data?.message || 'تعذّر الاتصال بالخادم.'));
    } finally {
      setSettingsLoading(false);
    }
  }

  // ── Filtered board rows ──────────────────────────────────────────────────────
  const boardRows = (weekData?.board || []).filter((row) => {
    if (boardFilter !== 'all' && row.status !== boardFilter) return false;
    if (boardSearch) {
      const q = boardSearch.toLowerCase();
      if (!row.studentName?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // ══════════════════════════════════════════════════════════════════════════
  //  RENDER
  // ══════════════════════════════════════════════════════════════════════════
  const tabs = [
    { id: 'overview', label: 'الخزينة والأرقام' },
    { id: 'board',    label: 'سجل المساهمات' },
    { id: 'expenses', label: 'أوجه الصرف' },
    ...(canManageTreasury ? [{ id: 'admin', label: `مراجعة الإيصالات${summary?.pendingCount ? ` (${summary.pendingCount})` : ''}` }] : []),
  ];

  return (
    <div style={{ direction: 'rtl', minHeight: '100vh', background: '#0a101d', padding: '0 0 60px' }}>
      {/* ── Toast ── */}
      {toastMsg && (
        <div style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999,
          background: '#1e293b', border: '1px solid rgba(245,158,11,0.4)',
          borderRadius: '14px', padding: '14px 20px', color: '#fbbf24',
          fontWeight: 'bold', fontSize: '14px', boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', gap: '10px',
        }}>
          <ShieldCheck size={18} /> {toastMsg}
        </div>
      )}

      {/* ── Header ── */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        borderBottom: '1px solid rgba(245,158,11,0.2)',
        padding: '32px 20px 24px',
        textAlign: 'center',
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: '64px', height: '64px', borderRadius: '18px', marginBottom: '14px',
          background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)' }}>
          <Wallet size={32} color="#f59e0b" />
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ffffff', margin: '0 0 6px' }}>
          الأمانة المالية — صندوق سند للتكافل
        </h1>
        <p style={{ fontSize: '14px', color: '#94a3b8', margin: 0 }}>
          سند | بداية لأثر يمتد — كل فرد يساهم بـ {settings?.weeklyAmount || 20} جنيهاً فقط أسبوعياً
        </p>
      </div>

      {/* ── Tabs ── */}
      <div style={{
        display: 'flex', gap: '8px', overflowX: 'auto', padding: '16px 20px 0',
        borderBottom: '1px solid rgba(255,255,255,0.08)', maxWidth: '1100px', margin: '0 auto',
      }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '10px 20px', borderRadius: '10px 10px 0 0', fontSize: '13px', fontWeight: 'bold',
              cursor: 'pointer', whiteSpace: 'nowrap', border: 'none', transition: 'all 0.2s',
              background: activeTab === t.id ? '#f59e0b' : 'rgba(255,255,255,0.05)',
              color: activeTab === t.id ? '#0b1622' : '#94a3b8',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 20px' }}>

        {/* ════════════════════════════════════════════════════════════════
            TAB: OVERVIEW
            ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <div>
            {/* ── Stat cards ── */}
            {loadingSummary ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                <Loader2 size={30} className="animate-spin" style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '28px' }}>
                <StatCard
                  icon={TrendingUp}
                  label="إجمالي التحصيل"
                  value={formatCurrency(summary?.totalCollected)}
                  accent="#10b981"
                  subtitle={`${summary?.approvedContributorsCount || 0} مساهم هذا الأسبوع`}
                />
                <StatCard
                  icon={TrendingDown}
                  label="إجمالي المنصرف"
                  value={formatCurrency(summary?.totalExpenses)}
                  accent="#ef4444"
                  subtitle={summary?.pendingCount ? `${summary.pendingCount} إيصال قيد المراجعة` : ''}
                />
                <StatCard
                  icon={Scale}
                  label="الرصيد الحالي في الخزينة"
                  value={formatCurrency(summary?.currentBalance)}
                  accent="#f59e0b"
                  subtitle="إجمالي التحصيل − إجمالي المنصرف"
                />
              </div>
            )}

            {/* ── Transfer Numbers Card ── */}
            <div style={{
              background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(245,158,11,0.2)',
              borderRadius: '18px', padding: '24px', marginBottom: '28px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 'bold', color: '#fbbf24', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Banknote size={20} /> أرقام التحويل الرسمية (انقر نسخ)
                </h2>
                {canManageTreasury && (
                  <button
                    onClick={() => { setSettingsForm(settings); setShowSettingsModal(true); }}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)',
                      color: '#fbbf24', borderRadius: '10px', padding: '7px 13px',
                      fontSize: '12px', fontWeight: 'bold', cursor: 'pointer',
                    }}
                  >
                    <Edit3 size={13} /> تعديل أرقام الحسابات
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                {[
                  { method: 'فودافون كاش', name: settings?.vodafoneCash?.holderName || 'باسم ثابت', number: settings?.vodafoneCash?.number || '01091152952', color: '#ef4444' },
                  { method: 'إنستا باي', name: settings?.instapay?.holderName || 'باسم زكريا', number: settings?.instapay?.number || '01141110684', color: '#10b981' },
                  { method: 'بنكك', name: settings?.bankak?.holderName || 'باسم زكريا آدم', number: settings?.bankak?.number || '3686347', color: '#3b82f6' },
                ].map((item) => (
                  <div key={item.method} style={{
                    background: 'rgba(255,255,255,0.03)', border: `1px solid ${item.color}33`,
                    borderRadius: '14px', padding: '16px 18px',
                    display: 'flex', flexDirection: 'column', gap: '8px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                      <span style={{ fontWeight: 'bold', color: '#ffffff', fontSize: '14px' }}>{item.method}</span>
                      {item.name && <span style={{ fontSize: '12px', color: '#64748b' }}>({item.name})</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '18px', fontWeight: 'bold', color: item.color, letterSpacing: '1px' }}>
                        {item.number}
                      </span>
                      <CopyButton value={item.number} />
                    </div>
                  </div>
                ))}

                {/* WhatsApp Notification */}
                <div style={{
                  background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)',
                  borderRadius: '14px', padding: '16px 18px',
                  display: 'flex', flexDirection: 'column', gap: '8px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MessageCircle size={14} color="#10b981" />
                    <span style={{ fontWeight: 'bold', color: '#ffffff', fontSize: '14px' }}>
                      {settings?.whatsapp?.holderName || 'واتساب إرسال الإشعار'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <a
                      href={formatWaLink(settings?.whatsapp?.number || '01141110684')}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '15px', fontWeight: 'bold', color: '#34d399', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      {settings?.whatsapp?.number || '01141110684'} <ExternalLink size={12} />
                    </a>
                    <CopyButton value={settings?.whatsapp?.number || '01141110684'} />
                  </div>
                </div>
              </div>
            </div>

            {/* ── My Personal Badge + Submit Payment ── */}
            {user && (
              <div style={{
                background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(245,158,11,0.2)',
                borderRadius: '18px', padding: '24px', marginBottom: '28px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px',
              }}>
                <div>
                  <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>مساهماتك الإجمالية حتى الآن</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#10b981' }}>
                    {formatCurrency(myTotalPaid)}
                  </div>
                  {myContribs.some(c => c.status === 'pending') && (
                    <div style={{ fontSize: '12px', color: '#fbbf24', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} /> لديك إيصال قيد المراجعة
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setShowSubmitModal(true)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#0b1622', border: 'none', borderRadius: '12px',
                    padding: '12px 22px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(245,158,11,0.35)',
                  }}
                >
                  <Upload size={16} /> رفع إيصال الدفع
                </button>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB: WEEKLY BOARD
            ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'board' && (
          <div>
            {/* Controls */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
              {/* Week selector */}
              <div style={{ position: 'relative', flex: '1', minWidth: '180px' }}>
                <ChevronDown size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
                <select
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 14px', paddingLeft: '32px',
                    background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px', color: '#ffffff', fontSize: '13px',
                    appearance: 'none', cursor: 'pointer', direction: 'rtl',
                  }}
                >
                  {(weekData?.availableWeeks || [getISOWeekKey()]).map((w) => (
                    <option key={w} value={w}>{w === getISOWeekKey() ? `${w} (الأسبوع الحالي)` : w}</option>
                  ))}
                  <option value="all">كل الأسابيع (الإجمالي)</option>
                </select>
              </div>

              {/* Search */}
              <div style={{ position: 'relative', flex: '2', minWidth: '200px' }}>
                <Search size={14} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input
                  type="text"
                  placeholder="بحث باسم الطالب..."
                  value={boardSearch}
                  onChange={(e) => setBoardSearch(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 36px 10px 14px',
                    background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px', color: '#ffffff', fontSize: '13px',
                    outline: 'none', direction: 'rtl', boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Filter pills */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { key: 'all',      label: 'الكل' },
                  { key: 'approved', label: 'دفع ✓' },
                  { key: 'pending',  label: 'قيد المراجعة' },
                  { key: 'unpaid',   label: 'لم يدفع' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setBoardFilter(f.key)}
                    style={{
                      padding: '7px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                      cursor: 'pointer', border: 'none', transition: 'all 0.2s',
                      background: boardFilter === f.key ? '#f59e0b' : 'rgba(255,255,255,0.08)',
                      color: boardFilter === f.key ? '#0b1622' : '#94a3b8',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingWeek ? (
              <div style={{ textAlign: 'center', padding: '50px', color: '#64748b' }}>
                <Loader2 size={30} style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : boardRows.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', color: '#475569', fontSize: '14px' }}>
                لا توجد نتائج مطابقة
              </div>
            ) : (
              <div style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', direction: 'rtl' }}>
                  <thead>
                    <tr style={{ background: 'rgba(245,158,11,0.1)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                      {['#', 'الاسم', 'حالة الأسبوع', 'المبلغ', 'طريقة الدفع', 'إجمالي المساهمات'].map((h) => (
                        <th key={h} style={{ padding: '12px 16px', textAlign: 'right', color: '#fbbf24', fontWeight: 'bold', fontSize: '12px' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {boardRows.map((row, i) => (
                      <tr key={row.studentId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.15s' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '12px 16px', color: '#475569' }}>{i + 1}</td>
                        <td style={{ padding: '12px 16px', color: '#ffffff', fontWeight: '600' }}>{row.studentName}</td>
                        <td style={{ padding: '12px 16px' }}><StatusBadge status={row.status} /></td>
                        <td style={{ padding: '12px 16px', color: '#94a3b8' }}>
                          {row.contribution ? formatCurrency(row.contribution.amount) : '—'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#94a3b8' }}>
                          {row.contribution?.paymentMethod || '—'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#10b981', fontWeight: 'bold' }}>
                          {formatCurrency(row.totalPaid)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Stats summary below table */}
            {weekData && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                {[
                  { label: 'دفعوا', count: weekData.board.filter(r => r.status === 'approved').length, color: '#10b981' },
                  { label: 'قيد المراجعة', count: weekData.board.filter(r => r.status === 'pending').length, color: '#f59e0b' },
                  { label: 'لم يدفعوا', count: weekData.board.filter(r => r.status === 'unpaid').length, color: '#64748b' },
                ].map((s) => (
                  <div key={s.label} style={{
                    background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px', padding: '8px 16px', fontSize: '12px', color: s.color, fontWeight: 'bold',
                  }}>
                    {s.label}: {s.count}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB: EXPENSES
            ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'expenses' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 'bold', color: '#fbbf24', margin: 0 }}>
                أوجه الصرف والمصروفات
              </h2>
              {canManageTreasury && (
                <button
                  onClick={() => setShowExpenseModal(true)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '7px',
                    background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444',
                    color: '#f87171', borderRadius: '10px', padding: '10px 18px',
                    fontSize: '13px', fontWeight: 'bold', cursor: 'pointer',
                  }}
                >
                  <PlusCircle size={15} /> تسجيل مصروف جديد
                </button>
              )}
            </div>

            {loadingExpenses ? (
              <div style={{ textAlign: 'center', padding: '50px', color: '#64748b' }}>
                <Loader2 size={30} style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : expenses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', color: '#475569', fontSize: '14px' }}>
                لا توجد مصروفات مسجّلة بعد
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {expenses.map((exp) => (
                  <div key={exp._id} style={{
                    background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(239,68,68,0.15)',
                    borderRadius: '14px', padding: '18px 20px',
                    display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap',
                  }}>
                    <div style={{ flex: 1, minWidth: '0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 'bold', fontSize: '15px', color: '#ffffff' }}>{exp.title}</span>
                        <CategoryBadge category={exp.category} />
                        <span style={{ fontSize: '11px', color: '#475569' }}>{formatDate(exp.spentAt)}</span>
                      </div>
                      {exp.description && (
                        <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 8px', lineHeight: '1.6' }}>{exp.description}</p>
                      )}
                      {exp.receiptUrl && (
                        <button
                          onClick={() => setLightboxUrl(exp.receiptUrl)}
                          style={{ fontSize: '12px', color: '#38bdf8', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: 0 }}
                        >
                          <Eye size={12} /> عرض الإيصال
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                      <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#f87171' }}>
                        − {formatCurrency(exp.amount)}
                      </span>
                      {canManageTreasury && (
                        <button
                          onClick={() => handleDeleteExpense(exp._id)}
                          title="حذف هذا المصروف"
                          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
                        >
                          <XCircle size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB: ADMIN REVIEW
            ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'admin' && canManageTreasury && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 'bold', color: '#fbbf24', margin: 0 }}>
                طلبات مراجعة الإيصالات ({pendingContribs.length} قيد المراجعة)
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={fetchPendingContribs}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: '10px', padding: '8px 14px', fontSize: '12px', cursor: 'pointer' }}
                >
                  <RefreshCw size={13} /> تحديث
                </button>
                {isAdmin && (
                  <button
                    onClick={() => { setResetConfirmText(''); setShowResetModal(true); }}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)',
                      color: '#f87171', borderRadius: '10px', padding: '8px 14px',
                      fontSize: '12px', fontWeight: 'bold', cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={13} /> تصفير بيانات التجربة
                  </button>
                )}
              </div>
            </div>

            {loadingAdmin ? (
              <div style={{ textAlign: 'center', padding: '50px', color: '#64748b' }}>
                <Loader2 size={30} style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : pendingContribs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', color: '#475569', fontSize: '14px' }}>
                <ShieldCheck size={32} style={{ marginBottom: '10px', color: '#10b981' }} />
                <div>لا توجد إيصالات بانتظار المراجعة 🎉</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {pendingContribs.map((c) => (
                  <div key={c._id} style={{
                    background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(245,158,11,0.2)',
                    borderRadius: '14px', padding: '18px 20px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
                      {/* Receipt thumbnail */}
                      {c.receiptUrl ? (
                        <button
                          onClick={() => setLightboxUrl(c.receiptUrl)}
                          title="عرض الإيصال بالحجم الكامل"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0 }}
                        >
                          <img
                            src={c.receiptUrl}
                            alt="إيصال"
                            style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '10px', border: '1px solid rgba(245,158,11,0.3)' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        </button>
                      ) : (
                        <div style={{ width: '72px', height: '72px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FileText size={24} color="#475569" />
                        </div>
                      )}

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#ffffff', marginBottom: '4px' }}>
                          {c.studentName}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                          <span>📅 الأسبوع: {c.weekLabel}</span>
                          <span>💳 {c.paymentMethod}</span>
                          <span>💰 {formatCurrency(c.amount)}</span>
                          <span>🕐 {formatDate(c.createdAt)}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => handleReview(c._id, 'approve')}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '6px',
                              background: 'rgba(16,185,129,0.15)', border: '1px solid #10b981',
                              color: '#34d399', borderRadius: '10px', padding: '8px 16px',
                              fontSize: '13px', fontWeight: 'bold', cursor: 'pointer',
                            }}
                          >
                            <CheckCircle size={14} /> تأكيد الدفع ✓
                          </button>
                          <button
                            onClick={() => setRejectModal({ contribId: c._id, reason: '' })}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '6px',
                              background: 'rgba(239,68,68,0.12)', border: '1px solid #ef4444',
                              color: '#f87171', borderRadius: '10px', padding: '8px 16px',
                              fontSize: '13px', fontWeight: 'bold', cursor: 'pointer',
                            }}
                          >
                            <Ban size={14} /> رفض ✗
                          </button>
                          {c.receiptUrl && (
                            <a
                              href={c.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(56,189,248,0.1)', border: '1px solid #38bdf8', color: '#38bdf8', borderRadius: '10px', padding: '8px 14px', fontSize: '12px', textDecoration: 'none', fontWeight: 'bold' }}
                            >
                              <Eye size={13} /> فتح الإيصال
                            </a>
                          )}
                          <button
                            onClick={() => handleDeleteContribution(c._id)}
                            title="حذف هذا الإيصال"
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '5px',
                              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)',
                              color: '#f87171', borderRadius: '10px', padding: '8px 12px',
                              fontSize: '12px', fontWeight: 'bold', cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} /> حذف
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════════
          MODALS
          ════════════════════════════════════════════════════════════════ */}

      {/* Submit Payment Modal */}
      {showSubmitModal && (
        <ModalOverlay onClose={() => setShowSubmitModal(false)}>
          <div style={{ maxWidth: '460px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#fbbf24', margin: 0 }}>
                رفع إيصال الدفع الأسبوعي
              </h2>
              <button onClick={() => setShowSubmitModal(false)} style={closeBtn}><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmitPayment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>الأسبوع</label>
                <input
                  type="text"
                  value={submitForm.weekLabel}
                  onChange={(e) => setSubmitForm({ ...submitForm, weekLabel: e.target.value })}
                  placeholder="مثال: 2026-W48"
                  style={inputStyle}
                />
                <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                  الأسبوع الحالي: {getISOWeekKey()}
                </div>
              </div>

              <div>
                <label style={labelStyle}>المبلغ (ج.م)</label>
                <input
                  type="number"
                  min="1"
                  value={submitForm.amount}
                  onChange={(e) => setSubmitForm({ ...submitForm, amount: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>طريقة الدفع</label>
                <select
                  value={submitForm.paymentMethod}
                  onChange={(e) => setSubmitForm({ ...submitForm, paymentMethod: e.target.value })}
                  style={inputStyle}
                >
                  {['فودافون كاش', 'إنستا باي', 'بنكك', 'نقدي'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>صورة الإيصال (اختياري)</label>
                <ReceiptFileInput file={submitFile} onChange={setSubmitFile} />
              </div>

              {submitMsg && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', fontSize: '13px',
                  background: submitMsg.startsWith('✅') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  border: `1px solid ${submitMsg.startsWith('✅') ? '#10b981' : '#ef4444'}`,
                  color: submitMsg.startsWith('✅') ? '#34d399' : '#f87171',
                }}>
                  {submitMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitLoading}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#0b1622', border: 'none', borderRadius: '12px',
                  padding: '13px', fontSize: '14px', fontWeight: 'bold', cursor: submitLoading ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  opacity: submitLoading ? 0.7 : 1,
                }}
              >
                {submitLoading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري الإرسال...</> : <><Upload size={16} /> إرسال الإيصال</>}
              </button>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* Add Expense Modal (Admin) */}
      {showExpenseModal && (
        <ModalOverlay onClose={() => setShowExpenseModal(false)}>
          <div style={{ maxWidth: '460px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#f87171', margin: 0 }}>
                تسجيل مصروف / أوجه صرف
              </h2>
              <button onClick={() => setShowExpenseModal(false)} style={closeBtn}><X size={18} /></button>
            </div>

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>عنوان المصروف *</label>
                <input type="text" value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  placeholder="مثال: مساهمة علاج طالب"
                  style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>الفئة</label>
                  <select value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    style={inputStyle}>
                    {['مرض', 'وفاة', 'ظروف طارئة', 'مناسبات', 'أخرى'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>المبلغ (ج.م) *</label>
                  <input type="number" min="1" value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    placeholder="0"
                    style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>وصف / تفاصيل</label>
                <textarea value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  rows={3}
                  placeholder="تفاصيل إضافية (اختياري)"
                  style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div>
                <label style={labelStyle}>إيصال / مستند (اختياري)</label>
                <ReceiptFileInput file={expenseFile} onChange={setExpenseFile} />
              </div>

              {expenseMsg && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', fontSize: '13px',
                  background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#f87171',
                }}>
                  {expenseMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={expenseLoading}
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: '#ffffff', border: 'none', borderRadius: '12px',
                  padding: '13px', fontSize: '14px', fontWeight: 'bold', cursor: expenseLoading ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  opacity: expenseLoading ? 0.7 : 1,
                }}
              >
                {expenseLoading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> جاري الحفظ...</> : 'تسجيل المصروف وخصمه'}
              </button>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <ModalOverlay onClose={() => setRejectModal(null)}>
          <div style={{ maxWidth: '400px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 'bold', color: '#f87171', margin: 0 }}>
                رفض الإيصال
              </h2>
              <button onClick={() => setRejectModal(null)} style={closeBtn}><X size={18} /></button>
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>سبب الرفض (اختياري)</label>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                rows={3}
                placeholder="مثال: الإيصال غير واضح، أو المبلغ غير مطابق..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setRejectModal(null)}
                style={{ flex: 1, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: '10px', padding: '11px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                إلغاء
              </button>
              <button
                onClick={() => { handleReview(rejectModal.contribId, 'reject', rejectModal.reason); setRejectModal(null); }}
                style={{ flex: 1, background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', color: '#f87171', borderRadius: '10px', padding: '11px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                تأكيد الرفض
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Reset Treasury Modal (Super Admin ONLY) */}
      {showResetModal && (
        <ModalOverlay onClose={() => setShowResetModal(false)}>
          <div style={{ maxWidth: '420px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 'bold', color: '#f87171', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} /> تصفير بيانات الخزينة
              </h2>
              <button onClick={() => setShowResetModal(false)} style={closeBtn}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: '1.7', marginBottom: '14px' }}>
              سيتم حذف <strong style={{ color: '#f87171' }}>جميع المساهمات والمصروفات</strong> من قاعدة البيانات بشكل نهائي. هذا الإجراء لا يمكن التراجع عنه.
            </p>
            <form onSubmit={handleResetTreasury}>
              <label style={labelStyle}>اكتب كلمة <strong style={{ color: '#fbbf24' }}>تصفير</strong> للتأكيد:</label>
              <input
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="تصفير"
                style={{ ...inputStyle, marginBottom: '16px' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: '10px', padding: '11px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={resetLoading || resetConfirmText.trim() !== 'تصفير'}
                  style={{
                    flex: 1, background: 'rgba(239,68,68,0.2)', border: '1px solid #ef4444',
                    color: '#f87171', borderRadius: '10px', padding: '11px', fontSize: '14px',
                    fontWeight: 'bold', cursor: (resetLoading || resetConfirmText.trim() !== 'تصفير') ? 'not-allowed' : 'pointer',
                    opacity: (resetLoading || resetConfirmText.trim() !== 'تصفير') ? 0.5 : 1,
                  }}
                >
                  {resetLoading ? 'جاري التصفير...' : 'تأكيد التصفير النهائي'}
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* Edit Payment Accounts Modal (Admin / Treasury Admin) */}
      {showSettingsModal && (
        <ModalOverlay onClose={() => setShowSettingsModal(false)}>
          <div style={{ maxWidth: '480px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#fbbf24', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Edit3 size={18} /> تعديل أرقام الحسابات الرسمية
              </h2>
              <button onClick={() => setShowSettingsModal(false)} style={closeBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[
                { key: 'vodafoneCash', label: 'فودافون كاش', color: '#ef4444' },
                { key: 'instapay', label: 'إنستا باي', color: '#10b981' },
                { key: 'bankak', label: 'بنكك', color: '#3b82f6' },
                { key: 'whatsapp', label: 'واتساب إرسال الإشعار', color: '#34d399' },
              ].map((acc) => (
                <div key={acc.key} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: acc.color, marginBottom: '8px' }}>{acc.label}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ ...labelStyle, fontSize: '11px' }}>الرقم / الحساب</label>
                      <input
                        type="text"
                        value={settingsForm[acc.key]?.number || ''}
                        onChange={(e) => setSettingsForm({
                          ...settingsForm,
                          [acc.key]: { ...(settingsForm[acc.key] || {}), number: e.target.value },
                        })}
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={{ ...labelStyle, fontSize: '11px' }}>اسم صاحب الحساب / العنوان</label>
                      <input
                        type="text"
                        value={settingsForm[acc.key]?.holderName || ''}
                        onChange={(e) => setSettingsForm({
                          ...settingsForm,
                          [acc.key]: { ...(settingsForm[acc.key] || {}), holderName: e.target.value },
                        })}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <div>
                <label style={labelStyle}>قيمة المساهمة الأسبوعية الافتراضية (ج.م)</label>
                <input
                  type="number"
                  min="1"
                  value={settingsForm.weeklyAmount || 20}
                  onChange={(e) => setSettingsForm({ ...settingsForm, weeklyAmount: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: '10px', padding: '11px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={settingsLoading}
                  style={{
                    flex: 1, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#0b1622', border: 'none', borderRadius: '10px', padding: '11px',
                    fontSize: '14px', fontWeight: 'bold', cursor: settingsLoading ? 'not-allowed' : 'pointer',
                    opacity: settingsLoading ? 0.7 : 1,
                  }}
                >
                  {settingsLoading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 9998,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
          }}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.1)', border: 'none', color: '#ffffff', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={20} />
          </button>
          <img
            src={lightboxUrl}
            alt="إيصال"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.6)', objectFit: 'contain' }}
            onError={(e) => { e.target.src = ''; e.target.alt = 'تعذّر تحميل الصورة'; }}
          />
        </div>
      )}

      {/* Spin animation injected once */}
      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Shared sub-components ───────────────────────────────────────────────────

function ModalOverlay({ children, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a', border: '1px solid rgba(245,158,11,0.2)',
          borderRadius: '20px', padding: '28px',
          width: '100%', maxWidth: '480px', margin: '0 auto',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          maxHeight: '90vh', overflowY: 'auto', direction: 'rtl',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ReceiptFileInput({ file, onChange }) {
  const ref = useRef();
  return (
    <div>
      <div
        onClick={() => ref.current?.click()}
        style={{
          border: '2px dashed rgba(245,158,11,0.3)', borderRadius: '12px',
          padding: '16px', textAlign: 'center', cursor: 'pointer',
          background: 'rgba(245,158,11,0.04)', transition: 'all 0.2s',
        }}
      >
        {file ? (
          <div style={{ fontSize: '13px', color: '#10b981', fontWeight: 'bold' }}>
            ✓ {file.name} ({(file.size / 1024).toFixed(0)} KB)
          </div>
        ) : (
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            <Upload size={18} style={{ display: 'inline-block', marginBottom: '4px', color: '#f59e0b' }} />
            <div>انقر لاختيار الإيصال (JPG, PNG, PDF)</div>
          </div>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*,.jfif,.jpg,.jpeg,.png,.webp,application/pdf" style={{ display: 'none' }}
        onChange={(e) => onChange(e.target.files?.[0] || null)} />
    </div>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const inputStyle = {
  width: '100%', padding: '10px 14px', borderRadius: '10px',
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
  color: '#ffffff', fontSize: '13px', outline: 'none',
  direction: 'rtl', boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block', fontSize: '13px', fontWeight: '600',
  color: '#94a3b8', marginBottom: '6px',
};

const closeBtn = {
  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
  color: '#94a3b8', borderRadius: '8px', width: '34px', height: '34px',
  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
  flexShrink: 0,
};

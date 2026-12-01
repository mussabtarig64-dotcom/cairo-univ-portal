import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config/api';
import {
  HeartHandshake,
  Users,
  HandHeart,
  Home,
  CheckCircle,
  Sparkles,
  ChevronRight,
  Shield,
  HelpCircle,
  PhoneCall,
  PlusCircle,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  MessageCircle,
  TrendingUp,
  CreditCard,
  Calendar,
  X,
} from 'lucide-react';
import AdminHubCMSModal from '../components/AdminHubCMSModal';
import { fetchHubContent, deleteHubContent } from '../utils/cmsApi';

const DEFAULT_CAMPAIGNS = [
  {
    _id: 'init-seed-1',
    title: 'صندوق التكافل الطبي ودعم العمليات الجراحية العاجلة',
    badge: 'حالة عاجلة',
    description: 'مبادرة إنسانية تكافلية لتغطية تكاليف العلاج والعمليات الجراحية الطارئة والأدوية الدورية للطلاب السودانيين بكلية العلوم جامعة القاهرة.',
    targetAmount: 50000,
    collectedAmount: 34500,
    currency: 'جنيه مصري',
    paymentMethods: {
      instapay: 'cairo.science.ssa@instapay',
      vodafoneCash: '01023456789',
      bankak: '2847192 (بنك الخرطوم)',
    },
    whatsappLink: 'https://chat.whatsapp.com/sample-medical-support',
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'init-seed-2',
    title: 'مبادرة سداد الرسوم الجامعية والدعم الأكاديمي الشامل',
    badge: 'دعم دراسي',
    description: 'كفالة ومساعدة الطلاب المتعثرين في سداد المصروفات الدراسية ورسوم استخراج البطاقات وإثبات القيد للفصل الدراسي الحالي لتفادي إيقاف القيد.',
    targetAmount: 75000,
    collectedAmount: 48000,
    currency: 'جنيه مصري',
    paymentMethods: {
      instapay: 'cairo.fees.fund@instapay',
      vodafoneCash: '01098765432',
      bankak: '1928374 (بنك الخرطوم)',
    },
    whatsappLink: 'https://chat.whatsapp.com/sample-academic-fund',
    expiresAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'init-seed-3',
    title: 'مشروع سكن الطوارئ والإعاشة للطلاب الوافدين الجدد',
    badge: 'إسكان وتكافل',
    description: 'تأمين مساكن طوارئ مؤقتة ومستلزمات إعاشة للطلاب الجدد القادمين من السودان حتى انتهاء إجراءات تسجيلهم وتسكينهم النهائي.',
    targetAmount: 30000,
    collectedAmount: 19200,
    currency: 'جنيه مصري',
    paymentMethods: {
      instapay: 'student.housing@instapay',
      vodafoneCash: '01122334455',
      bankak: '3049582 (بنك الخرطوم)',
    },
    whatsappLink: 'https://chat.whatsapp.com/sample-housing-group',
    expiresAt: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_VOLUNTEERS = [
  {
    _id: 'vol-1',
    title: 'لجنة استقبال الطلاب الجدد بمطار القاهرة والمواقف',
    name: 'لجنة استقبال الطلاب الجدد بمطار القاهرة والمواقف',
    description: 'الترحيب، التوجيه، وإجراءات الوصول والإقامة الأولى واستخراج بطاقات الاتصال المصرية.',
    members: '25 متطوعاً نشطاً',
    icon: '✈️',
    section: 'volunteer',
  },
  {
    _id: 'vol-2',
    title: 'فريق الدعم الميداني وحالات الطوارئ',
    name: 'فريق الدعم الميداني وحالات الطوارئ',
    description: 'التدخل السريع في الحالات الصحية والطارئة للطلاب على مدار 24 ساعة والتنسيق مع الأطباء.',
    members: '18 متطوعاً مسجلاً',
    icon: '🚑',
    section: 'volunteer',
  },
  {
    _id: 'vol-3',
    title: 'لجنة تنظيم الفعاليات والملتقيات الكبرى',
    name: 'لجنة تنظيم الفعاليات والملتقيات الكبرى',
    description: 'إدارة اللوجستيات، المسارح، البروتوكول، وتنظيم المعارض والمناسبات العلمية والثقافية.',
    members: '30 متطوعاً',
    icon: '🎪',
    section: 'volunteer',
  },
];

const DEFAULT_FAMILIES = [
  {
    _id: 'fam-1',
    title: 'أسرة النيلين الطلابية',
    name: 'أسرة النيلين الطلابية',
    scope: 'تجمع طلاب الخرطوم والوسط',
    description: 'ندوات فكرية، رحلات نيلية، وتكافل اجتماعي ومذاكرة جماعية.',
    lead: 'أحمد البدوي',
    author: 'أحمد البدوي',
    section: 'families',
  },
  {
    _id: 'fam-2',
    title: 'أسرة التاكا وسواكن',
    name: 'أسرة التاكا وسواكن',
    scope: 'تجمع طلاب الشرق والبحر الأحمر',
    description: 'معارض تراث البجا، دورات تدريبية، ولقاءات ثقافية تكافلية.',
    lead: 'إدريس محمد',
    author: 'إدريس محمد',
    section: 'families',
  },
  {
    _id: 'fam-3',
    title: 'أسرة كرمة والبركل',
    name: 'أسرة كرمة والبركل',
    scope: 'تجمع طلاب الشمالية ونهر النيل',
    description: 'توثيق التاريخ والحضارات القديمة والمذاكرة الجماعية لطلاب الأقسام.',
    lead: 'سيف الدين عثمان',
    author: 'سيف الدين عثمان',
    section: 'families',
  },
  {
    _id: 'fam-4',
    title: 'أسرة مرة والرمال الذهبية',
    name: 'أسرة مرة والرمال الذهبية',
    scope: 'تجمع طلاب كردفان ودارفور',
    description: 'أمسيات شعرية، بطولات رياضية، ومبادرات العون والمساندة الأخوية.',
    lead: 'منصور آدم',
    author: 'منصور آدم',
    section: 'families',
  },
];

export default function SocialHub() {
  const { activeTheme } = useTheme();
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('initiatives');

  // Initiatives (Solidarity Fund) State
  const [initiatives, setInitiatives] = useState([]);
  const [volunteerTeams, setVolunteerTeams] = useState([]);
  const [studentFamilies, setStudentFamilies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Live countdown clock ticker (updates every second)
  const [currentTime, setCurrentTime] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Copy feedback state: key = `${campaignId}-${method}`
  const [copiedKey, setCopiedKey] = useState(null);

  // Admin Campaign Modal (Create & Full Edit)
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [campaignFormData, setCampaignFormData] = useState({
    title: '',
    badge: 'مبادرة تكافل',
    description: '',
    imageUrl: '',
    targetAmount: '',
    collectedAmount: '0',
    currency: 'جنيه مصري',
    instapay: '',
    vodafoneCash: '',
    bankak: '',
    whatsappLink: '',
    durationDays: '30',
    expiresAt: '',
  });

  // Admin Quick Update Modal
  const [quickUpdateItem, setQuickUpdateItem] = useState(null);
  const [quickCollectedAmount, setQuickCollectedAmount] = useState('');
  const [isQuickSubmitting, setIsQuickSubmitting] = useState(false);

  // Notifications
  const [notification, setNotification] = useState('');

  // Legacy CMS modal for volunteer/families tabs
  const [isCmsModalOpen, setIsCmsModalOpen] = useState(false);
  const [editingCmsItem, setEditingCmsItem] = useState(null);

  const tabs = [
    { id: 'initiatives', label: 'المبادرات والتكافل الاجتماعي', icon: HeartHandshake, desc: 'صندوق الدعم وحملات التكافل' },
    { id: 'volunteer', label: 'التطوع والخدمة العامة', icon: HandHeart, desc: 'لجان العمل الميداني' },
    { id: 'support', label: 'دعم ومساندة الطلاب', icon: HelpCircle, desc: 'السكن، الإعانات، الإرشاد' },
    { id: 'families', label: 'نظام الأسر الطلابية', icon: Home, desc: 'أسر الأقسام والولايات' },
  ];

  // Helper to construct Admin Auth headers
  const getAdminHeaders = () => {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('ssa_token') ||
      (localStorage.getItem('currentUser')
        ? JSON.parse(localStorage.getItem('currentUser') || '{}').token
        : '') ||
      'ssa_token_admin_auto';

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'x-auth-token': token,
    };
  };

  // Fetch initiatives from MongoDB /api/initiatives
  const loadInitiatives = async () => {
    try {
      const url = `${API_BASE}/initiatives${isAdmin ? '?includeExpired=true' : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setInitiatives(json.data);
        }
      }
    } catch (err) {
      console.warn('Initiatives fetch error:', err.message);
    }
  };

  // Fetch volunteer and families content from CMS API
  const loadCmsContent = async () => {
    try {
      const dynamicItems = await fetchHubContent('social');
      if (Array.isArray(dynamicItems)) {
        const volunteers = dynamicItems.filter((i) => i.section === 'volunteer');
        const families = dynamicItems.filter((i) => i.section === 'families');
        setVolunteerTeams(volunteers);
        setStudentFamilies(families);
      }
    } catch (err) {
      console.warn('CMS content load error:', err.message);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    Promise.all([loadInitiatives(), loadCmsContent()]).finally(() => {
      setIsLoading(false);
    });
  }, [isAdmin]);

  // Handle Copy to Clipboard
  const handleCopy = (text, key) => {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
      } catch (e) {}
      document.body.removeChild(el);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Calculate live countdown
  const getCountdown = (expiresAt) => {
    if (!expiresAt) return { isExpired: false, text: 'حملة مستمرة' };
    const diff = new Date(expiresAt).getTime() - currentTime;
    if (diff <= 0) {
      return { isExpired: true, text: 'انتهت فترة الحملة' };
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return {
      isExpired: false,
      days,
      hours,
      minutes,
      seconds,
      text: `${days} يوم، ${hours} س، ${minutes} د، ${seconds} ث`,
    };
  };

  // Open Campaign Modal (Create or Edit)
  const handleOpenCampaignModal = (item = null) => {
    if (item) {
      setEditingCampaign(item);
      const expiryDate = item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '';
      setCampaignFormData({
        title: item.title || '',
        badge: item.badge || 'مبادرة تكافل',
        description: item.description || '',
        imageUrl: item.imageUrl || '',
        targetAmount: String(item.targetAmount || ''),
        collectedAmount: String(item.collectedAmount || '0'),
        currency: item.currency || 'جنيه مصري',
        instapay: item.paymentMethods?.instapay || '',
        vodafoneCash: item.paymentMethods?.vodafoneCash || '',
        bankak: item.paymentMethods?.bankak || '',
        whatsappLink: item.whatsappLink || '',
        durationDays: '30',
        expiresAt: expiryDate,
      });
    } else {
      setEditingCampaign(null);
      // Default expiry date: 30 days from now
      const defaultDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
      setCampaignFormData({
        title: '',
        badge: 'حالة عاجلة',
        description: '',
        imageUrl: '',
        targetAmount: '',
        collectedAmount: '0',
        currency: 'جنيه مصري',
        instapay: '',
        vodafoneCash: '',
        bankak: '',
        whatsappLink: '',
        durationDays: '30',
        expiresAt: defaultDate,
      });
    }
    setIsCampaignModalOpen(true);
  };

  // Submit Campaign Form (Create or Update)
  const handleSubmitCampaignForm = async (e) => {
    e.preventDefault();
    if (!campaignFormData.title.trim() || !campaignFormData.targetAmount || !campaignFormData.expiresAt) {
      alert('يرجى ملء جميع الحقول الإلزامية: عنوان المبادرة، المبلغ المستهدف، وتاريخ الانتهاء.');
      return;
    }

    const payload = {
      title: campaignFormData.title.trim(),
      badge: campaignFormData.badge.trim() || 'مبادرة تكافل',
      description: campaignFormData.description.trim(),
      imageUrl: campaignFormData.imageUrl.trim(),
      targetAmount: Number(campaignFormData.targetAmount) || 0,
      collectedAmount: Number(campaignFormData.collectedAmount) || 0,
      currency: campaignFormData.currency.trim() || 'جنيه مصري',
      paymentMethods: {
        instapay: campaignFormData.instapay.trim(),
        vodafoneCash: campaignFormData.vodafoneCash.trim(),
        bankak: campaignFormData.bankak.trim(),
      },
      whatsappLink: campaignFormData.whatsappLink.trim(),
      expiresAt: new Date(campaignFormData.expiresAt).toISOString(),
    };

    try {
      const isEdit = Boolean(editingCampaign?._id && !editingCampaign._id.startsWith('init-seed-'));
      const url = isEdit ? `${API_BASE}/initiatives/${editingCampaign._id}` : `${API_BASE}/initiatives`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAdminHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'فشل حفظ بيانات المبادرة');
      }

      const savedItem = data.data;
      if (isEdit) {
        setInitiatives((prev) => prev.map((item) => (item._id === savedItem._id ? savedItem : item)));
        setNotification('تم تحديث بيانات حملة التكافل بنجاح!');
      } else {
        setInitiatives((prev) => [savedItem, ...prev]);
        setNotification('تم إنشاء ونشر حملة التكافل الاجتماعي بنجاح!');
      }

      setIsCampaignModalOpen(false);
      setEditingCampaign(null);
      setTimeout(() => setNotification(''), 4000);
    } catch (err) {
      console.error('Save campaign error:', err);
      alert(err.message || 'تعذّر حفظ بيانات المبادرة في قاعدة البيانات.');
    }
  };

  // Delete Campaign
  const handleDeleteCampaign = async (campaignId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه المبادرة نهائياً من قاعدة البيانات؟')) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/initiatives/${campaignId}`, {
        method: 'DELETE',
        headers: getAdminHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'فشل حذف المبادرة من قاعدة البيانات.');
      }
      setInitiatives((prev) => prev.filter((item) => item._id !== campaignId));
      setNotification('تم حذف المبادرة نهائياً من قاعدة البيانات.');
      setTimeout(() => setNotification(''), 4000);
    } catch (err) {
      console.error('Delete initiative error:', err);
      alert(err.message || 'تعذّر حذف المبادرة من الخادم.');
    }
  };

  // Delete Volunteer Team or Student Family (CMS)
  const handleDeleteCmsItem = async (itemId, section) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا العنصر نهائياً من قاعدة البيانات؟')) {
      return;
    }
    try {
      await deleteHubContent(itemId, 'social');
      if (section === 'volunteer') {
        setVolunteerTeams((prev) => prev.filter((i) => i._id !== itemId));
      } else {
        setStudentFamilies((prev) => prev.filter((i) => i._id !== itemId));
      }
      setNotification('تم الحذف بنجاح.');
      setTimeout(() => setNotification(''), 4000);
    } catch (err) {
      console.error('Delete CMS item error:', err);
      alert(err.message || 'تعذّر الحذف من قاعدة البيانات.');
    }
  };

  // Submit Quick Update for Collected Amount
  const handleQuickUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!quickUpdateItem) return;

    const val = Number(quickCollectedAmount);
    if (isNaN(val) || val < 0) {
      alert('يرجى إدخال مبلغ صحيح.');
      return;
    }

    setIsQuickSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/initiatives/${quickUpdateItem._id}`, {
        method: 'PUT',
        headers: getAdminHeaders(),
        body: JSON.stringify({ collectedAmount: val }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'فشل التحديث في قاعدة البيانات');
      }

      const updated = data.data || { ...quickUpdateItem, collectedAmount: val };
      setInitiatives((prev) =>
        prev.map((item) => (item._id === quickUpdateItem._id ? updated : item))
      );
      setNotification(`تم تحديث المبلغ المجموع إلى ${val.toLocaleString()} ${quickUpdateItem.currency || 'ج.م'} بنجاح!`);
      setQuickUpdateItem(null);
      setQuickCollectedAmount('');
      setTimeout(() => setNotification(''), 4000);
    } catch (err) {
      console.error('Quick update error:', err);
      alert(err.message || 'تعذّر تحديث المبلغ في قاعدة البيانات.');
    } finally {
      setIsQuickSubmitting(false);
    }
  };

  // Filter active initiatives for normal users; admins see all
  const displayedInitiatives = initiatives.filter((item) => {
    if (isAdmin) return true;
    const cd = getCountdown(item.expiresAt);
    return !cd.isExpired;
  });

  return (
    <div style={{ minHeight: '90vh', paddingBottom: '80px', direction: 'rtl', color: '#f8fafc' }}>
      {/* Hero Header */}
      <div
        style={{
          position: 'relative',
          background: 'linear-gradient(135deg, #062b25 0%, #0d4439 50%, #1a332d 100%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '60px 20px 48px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid #10b981',
              padding: '6px 20px',
              borderRadius: '30px',
              color: '#34d399',
              fontSize: '14px',
              fontWeight: 'bold',
              marginBottom: '16px',
            }}
          >
            <HeartHandshake size={16} />
            <span>قطاع الشؤون الاجتماعية وصندوق التكافل الطلابي</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(28px, 5vw, 42px)',
              fontWeight: '900',
              color: '#ffffff',
              margin: '0 0 16px',
            }}
          >
            المبادرات والتكافل الاجتماعي ونظام الأسر
          </h1>

          <p
            style={{
              maxWidth: '820px',
              margin: '0 auto 26px',
              fontSize: '16px',
              lineHeight: '1.8',
              color: '#cbd5e1',
            }}
          >
            تجسيد حقيقي لقيم التراحم والأخوة السودانية برابطة طلاب كلية العلوم بجامعة القاهرة. حملات تكافل شفافة، تبرعات فورية عبر القنوات المعتمدة، ومساندة دائمة لكل طالب في ظروفه الطارئة.
          </p>

          {/* Admin Publish Trigger */}
          {isAdmin && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
              <button
                onClick={() => handleOpenCampaignModal()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#0b1622',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '12px',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(245, 158, 11, 0.4)',
                  transition: 'transform 0.2s',
                }}
              >
                <PlusCircle size={18} />
                <span>+ إطلاق حملة تكافل جديدة (Admin)</span>
              </button>

              <button
                onClick={() => {
                  setEditingCmsItem(null);
                  setIsCmsModalOpen(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#e2e8f0',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  padding: '12px 20px',
                  borderRadius: '12px',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                <Users size={16} />
                <span>إدارة لجان التطوع والأسر</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Global Notification Toast */}
      {notification && (
        <div style={{ maxWidth: '1200px', margin: '20px auto 0', padding: '0 20px' }}>
          <div
            style={{
              backgroundColor: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid #22c55e',
              color: '#34d399',
              padding: '14px 20px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              fontWeight: 'bold',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            }}
          >
            <CheckCircle2 size={20} />
            <span>{notification}</span>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ maxWidth: '1200px', margin: '30px auto 0', padding: '0 20px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            backgroundColor: '#0b1322',
            padding: '8px',
            borderRadius: '18px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: isSelected ? '2px solid #f59e0b' : '2px solid transparent',
                  background: isSelected ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                  color: isSelected ? '#fbbf24' : '#cbd5e1',
                  cursor: 'pointer',
                  fontWeight: isSelected ? 'bold' : '600',
                  fontSize: '14px',
                  textAlign: 'right',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon size={20} color={isSelected ? '#f59e0b' : '#94a3b8'} />
                <div>
                  <div>{tab.label}</div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 'normal' }}>
                    {tab.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: المبادرات والتكافل الاجتماعي (Solidarity Campaigns) */}
      {activeTab === 'initiatives' && (
        <div style={{ maxWidth: '1200px', margin: '30px auto 0', padding: '0 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: 'bold', color: '#ffffff', margin: '0 0 6px' }}>
                حملات التكافل وصندوق العون الطلابي
              </h2>
              <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>
                حملات قائمة تخضع للمتابعة الحية ومفتوحة للمساهمة والتبرع المباشر
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => handleOpenCampaignModal()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(245, 158, 11, 0.2)',
                  color: '#fbbf24',
                  border: '1px solid rgba(245, 158, 11, 0.5)',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                <PlusCircle size={15} />
                <span>حملة جديدة</span>
              </button>
            )}
          </div>

          {displayedInitiatives.length === 0 ? (
            <div
              style={{
                backgroundColor: '#0f172a',
                borderRadius: '18px',
                border: '1px dashed rgba(255, 255, 255, 0.15)',
                padding: '50px 20px',
                textAlign: 'center',
                color: '#94a3b8',
              }}
            >
              <HeartHandshake size={48} color="#f59e0b" style={{ margin: '0 auto 16px', opacity: 0.8 }} />
              <h3 style={{ color: '#ffffff', fontSize: '18px', marginBottom: '8px' }}>
                لا توجد حملات نشطة حالياً
              </h3>
              <p style={{ fontSize: '14px', maxWidth: '500px', margin: '0 auto' }}>
                جميع الحالات والمبادرات الحالية مكتملة بفضل الله وتكافل الطلاب. سيتم إعلان أي حالات جديدة هنا فور اعتمادها.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
              {displayedInitiatives.map((item) => {
                const target = item.targetAmount || 1;
                const collected = item.collectedAmount || 0;
                const remaining = Math.max(0, target - collected);
                const percent = Math.min(100, Math.round((collected / target) * 100));
                const countdown = getCountdown(item.expiresAt);

                return (
                  <div
                    key={item._id}
                    style={{
                      backgroundColor: '#0f172a',
                      borderRadius: '20px',
                      border: countdown.isExpired
                        ? '1px dashed #ef4444'
                        : '1px solid rgba(245, 158, 11, 0.25)',
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                    }}
                  >
                    {/* Top ambient gold accent */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        left: 0,
                        height: '4px',
                        background: countdown.isExpired
                          ? '#ef4444'
                          : 'linear-gradient(90deg, #10b981 0%, #f59e0b 50%, #eab308 100%)',
                      }}
                    />

                    <div>
                      {/* Badge + Live Countdown Pill */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginBottom: '14px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          style={{
                            backgroundColor:
                              item.badge === 'حالة عاجلة' || item.badge === 'حالة طارئة'
                                ? 'rgba(239, 68, 68, 0.18)'
                                : 'rgba(16, 185, 129, 0.18)',
                            color:
                              item.badge === 'حالة عاجلة' || item.badge === 'حالة طارئة'
                                ? '#f87171'
                                : '#34d399',
                            border: `1px solid ${
                              item.badge === 'حالة عاجلة' || item.badge === 'حالة طارئة'
                                ? 'rgba(239, 68, 68, 0.4)'
                                : 'rgba(16, 185, 129, 0.4)'
                            }`,
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Sparkles size={12} />
                          <span>{item.badge || 'مبادرة تكافل'}</span>
                        </span>

                        {/* Live Countdown Timer Badge */}
                        <div
                          style={{
                            backgroundColor: countdown.isExpired
                              ? 'rgba(239, 68, 68, 0.2)'
                              : 'rgba(245, 158, 11, 0.15)',
                            color: countdown.isExpired ? '#fca5a5' : '#fbbf24',
                            border: `1px solid ${
                              countdown.isExpired ? 'rgba(239, 68, 68, 0.4)' : 'rgba(245, 158, 11, 0.3)'
                            }`,
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            direction: 'rtl',
                          }}
                        >
                          <Clock size={13} />
                          <span>{countdown.text}</span>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <h3
                        style={{
                          fontSize: '18px',
                          fontWeight: '800',
                          color: '#ffffff',
                          margin: '0 0 10px',
                          lineHeight: '1.4',
                        }}
                      >
                        {item.title}
                      </h3>

                      <p
                        style={{
                          fontSize: '13px',
                          color: '#cbd5e1',
                          lineHeight: '1.7',
                          margin: '0 0 18px',
                        }}
                      >
                        {item.description}
                      </p>

                      {/* Financial Transparency Box (صندوق الشفافية المالية) */}
                      <div
                        style={{
                          backgroundColor: 'rgba(15, 23, 42, 0.75)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '14px',
                          padding: '14px',
                          marginBottom: '16px',
                        }}
                      >
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: '8px',
                            textAlign: 'center',
                          }}
                        >
                          {/* Target Amount */}
                          <div
                            style={{
                              backgroundColor: 'rgba(255, 255, 255, 0.03)',
                              padding: '8px 4px',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.05)',
                            }}
                          >
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
                              المبلغ المطلوب
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8' }}>
                              {target.toLocaleString()}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b' }}>{item.currency || 'ج.م'}</div>
                          </div>

                          {/* Collected Amount */}
                          <div
                            style={{
                              backgroundColor: 'rgba(16, 185, 129, 0.08)',
                              padding: '8px 4px',
                              borderRadius: '8px',
                              border: '1px solid rgba(16, 185, 129, 0.25)',
                            }}
                          >
                            <div style={{ fontSize: '11px', color: '#34d399', marginBottom: '4px' }}>
                              تم جمعه
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#10b981' }}>
                              {collected.toLocaleString()}
                            </div>
                            <div style={{ fontSize: '10px', color: '#34d399' }}>{item.currency || 'ج.م'}</div>
                          </div>

                          {/* Remaining Amount */}
                          <div
                            style={{
                              backgroundColor: 'rgba(245, 158, 11, 0.08)',
                              padding: '8px 4px',
                              borderRadius: '8px',
                              border: '1px solid rgba(245, 158, 11, 0.25)',
                            }}
                          >
                            <div style={{ fontSize: '11px', color: '#fbbf24', marginBottom: '4px' }}>
                              المتبقي
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#f59e0b' }}>
                              {remaining.toLocaleString()}
                            </div>
                            <div style={{ fontSize: '10px', color: '#fbbf24' }}>{item.currency || 'ج.م'}</div>
                          </div>
                        </div>

                        {/* Live Progress Bar */}
                        <div style={{ marginTop: '14px' }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              marginBottom: '6px',
                            }}
                          >
                            <span style={{ color: '#cbd5e1' }}>نسبة الإنجاز المالي:</span>
                            <span style={{ color: percent >= 100 ? '#10b981' : '#fbbf24' }}>
                              {percent}% {percent >= 100 ? '(مكتمل بالكامل 🎉)' : ''}
                            </span>
                          </div>

                          <div
                            style={{
                              height: '10px',
                              backgroundColor: '#1e293b',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                            }}
                          >
                            <div
                              style={{
                                width: `${percent}%`,
                                height: '100%',
                                background:
                                  percent >= 100
                                    ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                                    : 'linear-gradient(90deg, #10b981 0%, #f59e0b 60%, #eab308 100%)',
                                borderRadius: '10px',
                                transition: 'width 0.6s ease-in-out',
                                boxShadow: '0 0 10px rgba(245, 158, 11, 0.5)',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Payment Methods (طرق المساهمة والتبرع المباشر) */}
                      <div style={{ marginBottom: '16px' }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 'bold',
                            color: '#e2e8f0',
                            marginBottom: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <CreditCard size={14} color="#f59e0b" />
                          <span>حسابات التحويل المباشر المعتمدة (اضغط للنسخ):</span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {/* InstaPay */}
                          {item.paymentMethods?.instapay && (
                            <div
                              onClick={() => handleCopy(item.paymentMethods.instapay, `${item._id}-instapay`)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                backgroundColor: 'rgba(56, 189, 248, 0.08)',
                                border: '1px solid rgba(56, 189, 248, 0.25)',
                                padding: '8px 12px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                transition: 'background-color 0.15s',
                              }}
                              title="انقر لنسخ المعرف"
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 'bold' }}>
                                  إنستاباي:
                                </span>
                                <span style={{ fontSize: '12px', color: '#ffffff', fontFamily: 'monospace' }}>
                                  {item.paymentMethods.instapay}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#38bdf8' }}>
                                {copiedKey === `${item._id}-instapay` ? (
                                  <>
                                    <Check size={14} color="#34d399" />
                                    <span style={{ color: '#34d399', fontWeight: 'bold' }}>تم النسخ!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={13} />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Vodafone Cash */}
                          {item.paymentMethods?.vodafoneCash && (
                            <div
                              onClick={() =>
                                handleCopy(item.paymentMethods.vodafoneCash, `${item._id}-vodafone`)
                              }
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                backgroundColor: 'rgba(239, 68, 68, 0.08)',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                padding: '8px 12px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                              }}
                              title="انقر لنسخ الرقم"
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '11px', color: '#f87171', fontWeight: 'bold' }}>
                                  فودافون كاش:
                                </span>
                                <span style={{ fontSize: '12px', color: '#ffffff', fontFamily: 'monospace' }}>
                                  {item.paymentMethods.vodafoneCash}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#f87171' }}>
                                {copiedKey === `${item._id}-vodafone` ? (
                                  <>
                                    <Check size={14} color="#34d399" />
                                    <span style={{ color: '#34d399', fontWeight: 'bold' }}>تم النسخ!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={13} />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Bankak (بنكك - بنك الخرطوم) */}
                          {item.paymentMethods?.bankak && (
                            <div
                              onClick={() => handleCopy(item.paymentMethods.bankak, `${item._id}-bankak`)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                                border: '1px solid rgba(16, 185, 129, 0.25)',
                                padding: '8px 12px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                              }}
                              title="انقر لنسخ رقم الحساب"
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 'bold' }}>
                                  بنكك (الخرطوم):
                                </span>
                                <span style={{ fontSize: '12px', color: '#ffffff', fontFamily: 'monospace' }}>
                                  {item.paymentMethods.bankak}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#34d399' }}>
                                {copiedKey === `${item._id}-bankak` ? (
                                  <>
                                    <Check size={14} color="#34d399" />
                                    <span style={{ color: '#34d399', fontWeight: 'bold' }}>تم النسخ!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={13} />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* WhatsApp Group Link */}
                          {item.whatsappLink && (
                            <a
                              href={item.whatsappLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                backgroundColor: 'rgba(34, 197, 94, 0.12)',
                                border: '1px solid #22c55e',
                                color: '#34d399',
                                padding: '9px 12px',
                                borderRadius: '10px',
                                fontSize: '12px',
                                fontWeight: 'bold',
                                textDecoration: 'none',
                                marginTop: '4px',
                                transition: 'background-color 0.2s',
                              }}
                            >
                              <MessageCircle size={15} />
                              <span>مجموعة المتابعة والاستفسار (واتساب)</span>
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Admin Management Controls (Quick Update / Edit / Delete) */}
                    {isAdmin && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginTop: '16px',
                          paddingTop: '14px',
                          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                          flexWrap: 'wrap',
                        }}
                      >
                        {/* Quick Update Button */}
                        <button
                          onClick={() => {
                            setQuickUpdateItem(item);
                            setQuickCollectedAmount(String(item.collectedAmount || 0));
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: 'rgba(245, 158, 11, 0.18)',
                            border: '1px solid #f59e0b',
                            color: '#fbbf24',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          <TrendingUp size={13} />
                          <span>تحديث المجموع ⚡</span>
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            onClick={() => handleOpenCampaignModal(item)}
                            title="تعديل تفاصيل الحملة"
                            style={{
                              background: 'rgba(59, 130, 246, 0.15)',
                              border: '1px solid #3b82f6',
                              color: '#60a5fa',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                            }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteCampaign(item._id)}
                            title="حذف المبادرة"
                            style={{
                              background: 'rgba(239, 68, 68, 0.15)',
                              border: '1px solid #ef4444',
                              color: '#f87171',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: التطوع والخدمة العامة */}
      {activeTab === 'volunteer' && (
        <div style={{ maxWidth: '1200px', margin: '30px auto 0', padding: '0 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px' }}>
            {volunteerTeams.map((team) => (
              <div
                key={team._id}
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: '20px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                }}
              >
                <div>
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>{team.icon || '🤝'}</div>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#ffffff', margin: '0 0 8px' }}>
                    {team.name || team.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: '1.7', margin: '0 0 14px' }}>
                    {team.description}
                  </p>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: '#34d399', fontWeight: 'bold', background: 'rgba(0,0,0,0.25)', padding: '10px 14px', borderRadius: '10px' }}>
                    👥 قوة الفريق: {team.members || '20 متطوعاً'}
                  </div>

                  {isAdmin && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <button
                        onClick={() => {
                          setEditingCmsItem(team);
                          setIsCmsModalOpen(true);
                        }}
                        title="تعديل"
                        style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid #3b82f6', color: '#60a5fa', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteCmsItem(team._id, 'volunteer')}
                        title="حذف نهائي"
                        style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: دعم ومساندة الطلاب */}
      {activeTab === 'support' && (
        <div style={{ maxWidth: '1200px', margin: '30px auto 0', padding: '0 20px' }}>
          <div
            style={{
              backgroundColor: '#0f172a',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              padding: '30px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            }}
          >
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#ffffff', marginBottom: '18px' }}>
              خدمات الدعم والإرشاد الطلابي العاجل
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <h4 style={{ color: '#fbbf24', margin: '0 0 8px', fontSize: '16px' }}>🏢 السكن الجامعي والمغتربين</h4>
                <p style={{ color: '#cbd5e1', fontSize: '13px', lineHeight: '1.7', margin: 0 }}>
                  توفير قوائم الشقق الطلابية المعتمدة والتنسيق مع وكلاء الإسكان لتخفيض التأمين ورسوم الإيجار.
                </p>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <h4 style={{ color: '#38bdf8', margin: '0 0 8px', fontSize: '16px' }}>📜 الإجراءات القنصلية والإقامات</h4>
                <p style={{ color: '#cbd5e1', fontSize: '13px', lineHeight: '1.7', margin: 0 }}>
                  إرشادات استخراج إقامة الدراسة بمجمع التحرير والعباسية وتصديق الشهادات بالسفارة السودانية بالقاهرة.
                </p>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <h4 style={{ color: '#34d399', margin: '0 0 8px', fontSize: '16px' }}>🤝 الإرشاد النفسي والأكاديمي</h4>
                <p style={{ color: '#cbd5e1', fontSize: '13px', lineHeight: '1.7', margin: 0 }}>
                  جلسات استشارية مع أساتذة وخريجين لمساعدة الطلاب في التغلب على ضغوط الدراسة والغربة.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: نظام الأسر الطلابية */}
      {activeTab === 'families' && (
        <div style={{ maxWidth: '1200px', margin: '30px auto 0', padding: '0 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px' }}>
            {studentFamilies.map((fam) => (
              <div
                key={fam._id}
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: '20px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <Home size={22} color="#f59e0b" />
                    <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#ffffff', margin: 0 }}>
                      {fam.name || fam.title}
                    </h3>
                  </div>
                  {fam.scope && (
                    <div style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 'bold', marginBottom: '10px' }}>
                      النطاق: {fam.scope}
                    </div>
                  )}
                  <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: '1.7', margin: '0 0 14px' }}>
                    {fam.description}
                  </p>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: '#ffffff', background: 'rgba(0,0,0,0.25)', padding: '10px 14px', borderRadius: '10px' }}>
                    👤 <strong>مسؤول الأسرة:</strong> {fam.lead || fam.author || 'إدارة الرابطة'}
                  </div>

                  {isAdmin && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                      <button
                        onClick={() => {
                          setEditingCmsItem(fam);
                          setIsCmsModalOpen(true);
                        }}
                        title="تعديل"
                        style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid #3b82f6', color: '#60a5fa', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteCmsItem(fam._id, 'families')}
                        title="حذف نهائي"
                        style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Quick Update Modal */}
      {quickUpdateItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #f59e0b',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 25px 50px rgba(0,0,0,0.7)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={20} color="#f59e0b" />
                <h3 style={{ margin: 0, fontSize: '18px', color: '#ffffff', fontWeight: 'bold' }}>
                  تحديث المبلغ المجموع فودياً
                </h3>
              </div>
              <button
                onClick={() => setQuickUpdateItem(null)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '16px' }}>
              المبادرة: <strong>{quickUpdateItem.title}</strong>
              <br />
              المبلغ المستهدف: <strong>{quickUpdateItem.targetAmount?.toLocaleString()} {quickUpdateItem.currency || 'ج.م'}</strong>
            </div>

            <form onSubmit={handleQuickUpdateSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', color: '#fbbf24', fontWeight: 'bold', marginBottom: '8px' }}>
                  المبلغ المجموع حالياً ({quickUpdateItem.currency || 'جنيه مصري'}):
                </label>
                <input
                  type="number"
                  min="0"
                  value={quickCollectedAmount}
                  onChange={(e) => setQuickCollectedAmount(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setQuickUpdateItem(null)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: 'none',
                    color: '#cbd5e1',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isQuickSubmitting}
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    border: 'none',
                    color: '#0b1622',
                    padding: '10px 22px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '14px',
                  }}
                >
                  {isQuickSubmitting ? 'جاري الحفظ...' : 'حفظ التحديث الآن'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Full Campaign Modal (Create & Edit) */}
      {isCampaignModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #f59e0b',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '650px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HeartHandshake size={22} color="#f59e0b" />
                <h3 style={{ margin: 0, fontSize: '19px', color: '#ffffff', fontWeight: 'bold' }}>
                  {editingCampaign ? 'تعديل بيانات حملة التكافل' : 'إطلاق حملة تكافل وتبرع جديدة'}
                </h3>
              </div>
              <button
                onClick={() => setIsCampaignModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmitCampaignForm} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Title */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                  عنوان الحملة / المبادرة *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: كفالة طالب لإجراء عملية جراحية عاجلة"
                  value={campaignFormData.title}
                  onChange={(e) => setCampaignFormData({ ...campaignFormData, title: e.target.value })}
                  style={{
                    width: '100%',
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    color: '#ffffff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Badge & Target Amount */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                    شارة الحالة
                  </label>
                  <select
                    value={campaignFormData.badge}
                    onChange={(e) => setCampaignFormData({ ...campaignFormData, badge: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      color: '#ffffff',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="حالة عاجلة">حالة عاجلة</option>
                    <option value="حالة طارئة">حالة طارئة</option>
                    <option value="مبادرة تكافل">مبادرة تكافل</option>
                    <option value="دعم دراسي">دعم دراسي</option>
                    <option value="إسكان وتكافل">إسكان وتكافل</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                    المبلغ المطلوب جمعه (جنيه مصري) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="50000"
                    value={campaignFormData.targetAmount}
                    onChange={(e) => setCampaignFormData({ ...campaignFormData, targetAmount: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      color: '#ffffff',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Initial Collected Amount & Expiration Date */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                    تم جمعه حالياً (المبلغ الأولي)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={campaignFormData.collectedAmount}
                    onChange={(e) => setCampaignFormData({ ...campaignFormData, collectedAmount: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      color: '#ffffff',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                    تاريخ ووقت انتهاء الحملة *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={campaignFormData.expiresAt}
                    onChange={(e) => setCampaignFormData({ ...campaignFormData, expiresAt: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      color: '#ffffff',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#cbd5e1', marginBottom: '6px' }}>
                  وصف وتفاصيل الحالة الإنسانية *
                </label>
                <textarea
                  required
                  rows="3"
                  placeholder="شرح تفاصيل المبادرة أو الحالة الطارئة، وأين ستوجه أموال التبرع..."
                  value={campaignFormData.description}
                  onChange={(e) => setCampaignFormData({ ...campaignFormData, description: e.target.value })}
                  style={{
                    width: '100%',
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    color: '#ffffff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Payment Accounts */}
              <div
                style={{
                  backgroundColor: 'rgba(0,0,0,0.3)',
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ fontSize: '13px', color: '#fbbf24', fontWeight: 'bold', marginBottom: '10px' }}>
                  💳 تفاصيل وحسابات التحويل (تظهر بأزرار نسخ سريعة):
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#38bdf8', marginBottom: '4px' }}>
                      إنستاباي (InstaPay)
                    </label>
                    <input
                      type="text"
                      placeholder="user@instapay"
                      value={campaignFormData.instapay}
                      onChange={(e) => setCampaignFormData({ ...campaignFormData, instapay: e.target.value })}
                      style={{
                        width: '100%',
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        color: '#ffffff',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#f87171', marginBottom: '4px' }}>
                      فودافون كاش
                    </label>
                    <input
                      type="text"
                      placeholder="010XXXXXXXX"
                      value={campaignFormData.vodafoneCash}
                      onChange={(e) => setCampaignFormData({ ...campaignFormData, vodafoneCash: e.target.value })}
                      style={{
                        width: '100%',
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        color: '#ffffff',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#34d399', marginBottom: '4px' }}>
                      بنكك (بنك الخرطوم)
                    </label>
                    <input
                      type="text"
                      placeholder="رقم الحساب"
                      value={campaignFormData.bankak}
                      onChange={(e) => setCampaignFormData({ ...campaignFormData, bankak: e.target.value })}
                      style={{
                        width: '100%',
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        color: '#ffffff',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#a7f3d0', marginBottom: '4px' }}>
                    رابط مجموعة واتساب للمتابعة (اختياري)
                  </label>
                  <input
                    type="url"
                    placeholder="https://chat.whatsapp.com/..."
                    value={campaignFormData.whatsappLink}
                    onChange={(e) => setCampaignFormData({ ...campaignFormData, whatsappLink: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(34, 197, 94, 0.3)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      color: '#ffffff',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Submit / Cancel Buttons */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsCampaignModalOpen(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: 'none',
                    color: '#cbd5e1',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    border: 'none',
                    color: '#0b1622',
                    padding: '10px 24px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '14px',
                    boxShadow: '0 4px 15px rgba(245, 158, 11, 0.3)',
                  }}
                >
                  {editingCampaign ? 'حفظ التعديلات' : 'نشر الحملة الآن'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Legacy CMS Modal for Volunteer & Families */}
      <AdminHubCMSModal
        hub="social"
        section={activeTab}
        sectionsList={tabs}
        editingItem={editingCmsItem}
        isOpen={isCmsModalOpen}
        onClose={() => {
          setIsCmsModalOpen(false);
          setEditingCmsItem(null);
        }}
        onSaved={(item, action) => {
          if (item.section === 'volunteer') {
            setVolunteerTeams((prev) =>
              action === 'create'
                ? [item, ...prev]
                : prev.map((v) => ((v._id || v.id) === (item._id || item.id) ? item : v))
            );
          } else if (item.section === 'families') {
            setStudentFamilies((prev) =>
              action === 'create'
                ? [item, ...prev]
                : prev.map((f) => ((f._id || f.id) === (item._id || item.id) ? item : f))
            );
          }
          setNotification('تم حفظ المحتوى بنجاح!');
          setTimeout(() => setNotification(''), 4000);
        }}
      />
    </div>
  );
}

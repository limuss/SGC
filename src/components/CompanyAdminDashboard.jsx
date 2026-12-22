import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Mail,
  Phone,
  Trash2,
  ClipboardCheck,
  Search,
  Download,
  FileText,
  Save,
  ArrowLeft,
  HardDrive,
  CheckCheck,
  AlertCircle,
  LogOut,
  RotateCw,
  Settings,
  ExternalLink,
  ShieldCheck,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  auth,
  isAuthorizedAdmin,
  loginWithGoogle,
  logoutUser,
  updateInquiryInFirestore,
  formatGoogleAuthError,
  onAuthStateChanged
} from '../lib/firestorePlaceholder';
import { getFormBoldFormId, setFormBoldFormId, testFormBoldEndpoint } from '../lib/formbold';
import { isInstantGoldQuoteLead } from '../lib/googleSheets';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';
import GoogleSheetsSyncHub from './GoogleSheetsSyncHub';

export default function CompanyAdminDashboard({
  isOpen,
  onClose,
  inquiries,
  onDeleteInquiry,
  onUpdateInquiries,
  isLoadingLeads = false
}) {
  const { isDark } = useTheme();

  // Google-only Firebase Auth state (no hardcoded usernames, passwords, hints, or sessionStorage bypass)
  const [authReady, setAuthReady] = useState(false);
  const [googleAdminUser, setGoogleAdminUser] = useState(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showNewTabHelper, setShowNewTabHelper] = useState(false);

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const isAdminAuth = Boolean(googleAdminUser);

  // Sync verified SGC Admin session via Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (isAuthorizedAdmin(user)) {
          setGoogleAdminUser(user);
          setLoginError('');
          setShowNewTabHelper(false);
        } else {
          setGoogleAdminUser(null);
        }
      } else {
        setGoogleAdminUser(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setLoginError('');
    setShowNewTabHelper(false);
    setIsSigningIn(true);
    try {
      const user = await loginWithGoogle();
      if (!user) return;
      if (!isAuthorizedAdmin(user)) {
        const attemptedEmail = user.email || 'this Google account';
        await logoutUser();
        setLoginError(
          `Access denied for ${attemptedEmail}. Please sign in with one of the authorized SGC administrator Gmail accounts.`
        );
      }
    } catch (err) {
      const code = err?.code || '';
      if (
        isInIframe &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/unauthorized-domain')
      ) {
        setShowNewTabHelper(true);
      }
      setLoginError(formatGoogleAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAdminLogout = async () => {
    setGoogleAdminUser(null);
    try {
      await logoutUser();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Diagnostics state
  const [rtdbTests, setRtdbTests] = useState([]);
  const [isTestingRtdb, setIsTestingRtdb] = useState(false);

  const runDiagnostics = () => {
    setIsTestingRtdb(true);
    setTimeout(() => {
      const stored = localStorage.getItem('sgc_customer_inquiries');
      const count = stored ? JSON.parse(stored).length : 0;
      const sizeEstimate = stored ? ((stored.length * 2) / 1024).toFixed(2) : '0.00';

      const tests = [
        {
          region: 'Firebase Cloud Firestore',
          status: googleAdminUser ? 'success' : 'warning',
          url: googleAdminUser ? `firestore://${googleAdminUser.email}` : 'firestore://signed-out',
          details: googleAdminUser
            ? `Live Cloud Firestore stream active for verified admin ${googleAdminUser.email}. Total synced inquiries: ${inquiries.length}.`
            : 'Sign in with Google to synchronize Cloud Firestore.'
        },
        {
          region: 'Local Browser Cache',
          status: 'success',
          url: 'browser://localStorage/sgc_customer_inquiries',
          details: `Offline backup cache healthy (${count} records, ~${sizeEstimate} kB used).`
        }
      ];

      const currentFormBoldId = getFormBoldFormId();
      const isCustomFormBold = currentFormBoldId && currentFormBoldId !== 'YOUR_FORMBOLD_ID';
      tests.push({
        region: 'FormBold Email Relay',
        status: isCustomFormBold ? 'success' : 'info',
        url: `https://formbold.com/s/${currentFormBoldId}`,
        details: isCustomFormBold
          ? `Connected to FormBold Form [${currentFormBoldId}] for instant email notifications.`
          : 'Optional email relay ready. Enter a FormBold Form ID below to forward lead alerts.'
      });

      setRtdbTests(tests);
      setIsTestingRtdb(false);
    }, 220);
  };

  // FormBold configuration state
  const [formBoldInput, setFormBoldInput] = useState(() => getFormBoldFormId());
  const [isTestingFormBold, setIsTestingFormBold] = useState(false);
  const [formBoldStatus, setFormBoldStatus] = useState({ state: 'idle', message: '' });

  const handleSaveAndTestFormBold = async () => {
    const cleanId = formBoldInput.trim();
    if (!cleanId) {
      setFormBoldStatus({
        state: 'warning',
        message: 'Please enter a valid FormBold Form ID (e.g. 9Qx1M).'
      });
      return;
    }

    setFormBoldFormId(cleanId);
    setIsTestingFormBold(true);
    setFormBoldStatus({ state: 'testing', message: 'Testing FormBold endpoint connectivity...' });

    const result = await testFormBoldEndpoint(cleanId);
    setIsTestingFormBold(false);
    if (result.success) {
      setFormBoldStatus({
        state: 'success',
        message: `FormBold accepted the test payload for form [${cleanId}].`
      });
      runDiagnostics();
    } else {
      setFormBoldStatus({
        state: 'error',
        message: `${result.message} (Form ID saved locally).`
      });
      runDiagnostics();
    }
  };

  useEffect(() => {
    if (isOpen && isAdminAuth) {
      runDiagnostics();
    }
  }, [isOpen, isAdminAuth, inquiries.length]);

  // Filter, search & sorting states
  const [searchQuery, setSearchQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Selected Inquiry for Detail Inspector & inline delete confirmation
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [adminNotesText, setAdminNotesText] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  if (!isOpen) return null;

  // Helper labels & styling mappings
  const getBusinessLabel = (sect) => {
    switch (sect) {
      case 'gold':
        return {
          text: 'SGC Gold',
          style: 'text-amber-800 dark:text-yellow-400 font-semibold'
        };
      case 'catering':
        return {
          text: 'Salafiya Catering',
          style: 'text-emerald-700 dark:text-emerald-400 font-semibold'
        };
      case 'real_estate':
        return {
          text: 'Salafi Real Estate',
          style: 'text-indigo-700 dark:text-indigo-400 font-semibold'
        };
      default:
        return {
          text: 'General SGC',
          style: 'text-stone-700 dark:text-gray-300 font-semibold'
        };
    }
  };

  const getStatusLabelAndStyles = (status) => {
    const activeStatus = status || 'new';
    switch (activeStatus) {
      case 'new':
        return {
          text: 'New Lead',
          color: 'text-amber-800 dark:text-yellow-400 bg-amber-50 dark:bg-yellow-500/10 border-amber-300/70 dark:border-yellow-500/25'
        };
      case 'contacted':
        return {
          text: 'In Touch',
          color: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25'
        };
      case 'processed':
        return {
          text: 'Deal Closed',
          color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25'
        };
      case 'declined':
        return {
          text: 'Archived',
          color: 'text-stone-600 dark:text-gray-400 bg-stone-100 dark:bg-white/5 border-stone-200 dark:border-white/10'
        };
      default:
        return {
          text: 'New Lead',
          color: 'text-amber-800 dark:text-yellow-400 bg-amber-50 dark:bg-yellow-500/10 border-amber-300/70 dark:border-yellow-500/25'
        };
    }
  };

  // Update status or notes directly in Cloud Firestore + parent state
  const handleUpdateInquiryField = async (id, updatedFields) => {
    const target = inquiries.find((i) => i.id === id);
    if (!target) return;

    const merged = { ...target, ...updatedFields };
    const updated = inquiries.map((inq) => (inq.id === id ? merged : inq));
    onUpdateInquiries(updated);

    if (selectedInquiry && selectedInquiry.id === id) {
      setSelectedInquiry(merged);
    }

    try {
      await updateInquiryInFirestore(id, updatedFields);
    } catch (err) {
      console.error('[Firestore] Failed to update inquiry field:', err);
      setFeedbackMsg({
        type: 'error',
        text: 'Could not save update to Cloud Firestore. Please verify your internet connection.'
      });
    }
  };

  const openInquiryInspector = (inq) => {
    setSelectedInquiry(inq);
    setAdminNotesText(inq.adminNotes || '');
  };

  const saveAdminNotesOfInquiry = () => {
    if (!selectedInquiry) return;
    handleUpdateInquiryField(selectedInquiry.id, { adminNotes: adminNotesText });
    setFeedbackMsg({
      type: 'success',
      text: `Saved cloud notes for ${selectedInquiry.name}.`
    });
  };

  // Download individual customer detailed summary file
  const downloadSingleCustomerReport = (inq) => {
    const reportHeadline = `=== SALAFIYA GROUP OF COMPANIES - CUSTOMER DETAIL REPORT ===\n`;
    const reportData = [
      `Inquiry ID:          ${inq.id}`,
      `Submitted On (IST):  ${inq.date}`,
      `Client Full Name:    ${inq.name}`,
      `Email Address:       ${inq.email || 'N/A'}`,
      `Phone Number:        ${inq.phone}`,
      `Business Division:   ${getBusinessLabel(inq.businessSection).text}`,
      `Lead Status:         ${(inq.status || 'new').toUpperCase()}`,
      `Auto-Saved to Sheet: ${inq.syncedToSheets ? 'YES' : 'NO'}`,
      `\n--- CLIENT REQUIREMENTS & MESSAGE ---`,
      `${inq.message}`,
      `\n--- INTERNAL ADMINISTRATIVE NOTES ---`,
      `${inq.adminNotes || 'No notes recorded.'}\n`
    ].join('\n');

    const combinedBlob = new Blob([reportHeadline + reportData], {
      type: 'text/plain;charset=utf-8'
    });
    const localUrl = URL.createObjectURL(combinedBlob);

    const clickTrigger = document.createElement('a');
    clickTrigger.href = localUrl;
    clickTrigger.download = `SGC_Lead_Report_${(inq.name || 'Client').replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(clickTrigger);
    clickTrigger.click();
    document.body.removeChild(clickTrigger);
    URL.revokeObjectURL(localUrl);
  };

  // Download Company-wide Consolidated Excel-compatible CSV file
  const downloadConsolidatedSpreadsheet = () => {
    if (inquiries.length === 0) {
      setFeedbackMsg({ type: 'error', text: 'There are no leads to export yet.' });
      return;
    }

    const formatCSVField = (val) => {
      if (val === undefined || val === null) return '""';
      const cleanVal = String(val).replace(/"/g, '""');
      return `"${cleanVal}"`;
    };

    const csvHeaders = [
      'Inquiry ID',
      'Date & Time (IST)',
      'Customer Name',
      'Email Address',
      'Phone Number',
      'Business Division',
      'Customer Message/Requirements',
      'Auto-Saved to Sheet',
      'Admin Status',
      'Administrative Notes'
    ].join(',');

    const csvRows = inquiries.map((inq) =>
      [
        formatCSVField(inq.id),
        formatCSVField(inq.date),
        formatCSVField(inq.name),
        formatCSVField(inq.email || ''),
        formatCSVField(inq.phone),
        formatCSVField(getBusinessLabel(inq.businessSection).text),
        formatCSVField(inq.message),
        formatCSVField(inq.syncedToSheets ? 'Yes' : 'No'),
        formatCSVField(inq.status || 'new'),
        formatCSVField(inq.adminNotes || '')
      ].join(',')
    );

    const csvContent = '\uFEFF' + [csvHeaders, ...csvRows].join('\n');
    const compiledBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const localUrl = URL.createObjectURL(compiledBlob);

    const clickTrigger = document.createElement('a');
    clickTrigger.href = localUrl;
    clickTrigger.download = `SGC_Business_Leads_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(clickTrigger);
    clickTrigger.click();
    document.body.removeChild(clickTrigger);
    URL.revokeObjectURL(localUrl);
  };

  // Raw JSON Backup downloader
  const downloadJSONBackup = () => {
    const jsonStr = JSON.stringify(inquiries, null, 2);
    const compiledBlob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const localUrl = URL.createObjectURL(compiledBlob);

    const clickTrigger = document.createElement('a');
    clickTrigger.href = localUrl;
    clickTrigger.download = `SGC_Leads_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(clickTrigger);
    clickTrigger.click();
    document.body.removeChild(clickTrigger);
    URL.revokeObjectURL(localUrl);
  };

  // Filter & sort pipeline
  const filteredInquiries = inquiries.filter((inq) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      (inq.name || '').toLowerCase().includes(searchLower) ||
      (inq.phone || '').toLowerCase().includes(searchLower) ||
      (inq.email && inq.email.toLowerCase().includes(searchLower)) ||
      (inq.message || '').toLowerCase().includes(searchLower) ||
      (inq.id || '').toLowerCase().includes(searchLower);

    const matchesDivision = divisionFilter === 'all' || inq.businessSection === divisionFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'new' && (!inq.status || inq.status === 'new')) ||
      inq.status === statusFilter;

    return matchesSearch && matchesDivision && matchesStatus;
  });

  const sortedFilteredInquiries = [...filteredInquiries].sort((a, b) => {
    if (sortBy === 'newest') {
      const idA = Number(String(a.id || '').replace('inq-', '')) || 0;
      const idB = Number(String(b.id || '').replace('inq-', '')) || 0;
      return idB - idA;
    }
    if (sortBy === 'oldest') {
      const idA = Number(String(a.id || '').replace('inq-', '')) || 0;
      const idB = Number(String(b.id || '').replace('inq-', '')) || 0;
      return idA - idB;
    }
    if (sortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
    if (sortBy === 'name-desc') return (b.name || '').localeCompare(a.name || '');
    return 0;
  });

  // Stats metrics
  const totalLeadsCount = inquiries.length;
  const pendingFollowUpCount = inquiries.filter((inq) => !inq.status || inq.status === 'new').length;
  const instantGoldQuotes = inquiries.filter(isInstantGoldQuoteLead);
  const autoSavedSheetCount = instantGoldQuotes.filter((inq) => inq.syncedToSheets).length;
  const goldCount = inquiries.filter((inq) => inq.businessSection === 'gold').length;
  const cateringCount = inquiries.filter((inq) => inq.businessSection === 'catering').length;
  const realEstateCount = inquiries.filter((inq) => inq.businessSection === 'real_estate').length;
  const generalCount = inquiries.filter((inq) => inq.businessSection === 'general').length;

  const getInquiryDateObj = (inq) => {
    if (!inq) return new Date();
    if (inq.createdAt) {
      if (typeof inq.createdAt.toDate === 'function') return inq.createdAt.toDate();
      if (inq.createdAt.seconds) return new Date(inq.createdAt.seconds * 1000);
      return new Date(inq.createdAt);
    }
    if (inq.id && inq.id.startsWith('inq-')) {
      const ts = parseInt(inq.id.split('-')[1], 10);
      if (!isNaN(ts)) return new Date(ts);
    }
    if (inq.date) {
      const cleanDateStr = inq.date.split(',')[0];
      const parsed = Date.parse(cleanDateStr);
      if (!isNaN(parsed)) return new Date(parsed);
    }
    return new Date();
  };

  const get7DaysChartData = () => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

      data.push({
        dateKey,
        label,
        'Total Leads': 0,
        Gold: 0,
        Catering: 0,
        'Real Estate': 0,
        General: 0
      });
    }

    inquiries.forEach((inq) => {
      if (!inq) return;
      const inqDate = getInquiryDateObj(inq);
      const inqKey = `${inqDate.getFullYear()}-${String(inqDate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(inqDate.getDate()).padStart(2, '0')}`;

      const dayItem = data.find((d) => d.dateKey === inqKey);
      if (dayItem) {
        dayItem['Total Leads'] += 1;
        if (inq.businessSection === 'gold') dayItem.Gold += 1;
        else if (inq.businessSection === 'catering') dayItem.Catering += 1;
        else if (inq.businessSection === 'real_estate') dayItem['Real Estate'] += 1;
        else dayItem.General += 1;
      }
    });

    return data;
  };

  const chartData = get7DaysChartData();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF7F2] dark:bg-[#060810] text-stone-900 dark:text-gray-100 flex flex-col min-h-screen transition-colors duration-300">
      {/* Top Admin Header Bar */}
      <div className="bg-white dark:bg-[#0b0e19] border-b border-stone-200 dark:border-white/10 px-4 sm:px-6 py-2.5 flex justify-between items-center text-xs select-none">
        <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-yellow-500 whitespace-nowrap">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>SGC Admin Portal</span>
        </div>

        <div className="flex items-center gap-3">
          {googleAdminUser && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-stone-600 dark:text-gray-300 font-mono">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {googleAdminUser.email}
              </span>
            </div>
          )}
          <ThemeToggle variant="gold" />
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-start">
        <AnimatePresence mode="wait">
          {!authReady ? (
            <motion.div
              key="auth-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-md w-full mx-auto my-auto bg-white dark:bg-[#0d111d] rounded-2xl border border-stone-200 dark:border-white/10 p-10 text-center space-y-3"
            >
              <div className="w-8 h-8 border-2 border-amber-600 dark:border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-stone-600 dark:text-gray-400">
                Checking administrator session...
              </p>
            </motion.div>
          ) : !isAdminAuth ? (
            /* GOOGLE-ONLY ADMIN SIGN-IN GATE (Zero passwords, zero hints) */
            <motion.div
              key="google-login-gate"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="max-w-md w-full mx-auto my-auto bg-white dark:bg-[#0d111d] rounded-2xl border border-stone-200 dark:border-white/10 shadow-xl overflow-hidden"
            >
              <div className="p-8 bg-[#F3EDE2] dark:bg-[#101525] border-b border-stone-200 dark:border-white/10 text-center relative">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close admin login"
                  className="absolute top-4 right-4 p-2 rounded-full bg-stone-200/70 dark:bg-white/5 text-stone-600 dark:text-gray-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-300/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="w-12 h-12 rounded-xl border border-amber-600/25 dark:border-yellow-500/25 bg-amber-500/10 dark:bg-yellow-500/10 mx-auto flex items-center justify-center mb-4 text-amber-800 dark:text-yellow-500">
                  <ShieldCheck className="w-6 h-6" />
                </div>

                <h2 className="font-serif text-2xl font-black tracking-tight text-stone-900 dark:text-white">
                  Salafiya Group Admin
                </h2>
                <p className="text-xs text-stone-600 dark:text-gray-400 mt-1.5 leading-relaxed">
                  Authorized administrators sign in with Google to view live leads and manage Auto-Save settings.
                </p>
              </div>

              <div className="p-8 space-y-5">
                {loginError && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 rounded-xl text-xs text-red-700 dark:text-red-400 space-y-2.5 text-left">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{loginError}</span>
                    </div>
                    {(showNewTabHelper || isInIframe) && (
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 border border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200 font-semibold hover:bg-red-100/50 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open App in New Tab to Sign In</span>
                      </a>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="w-full min-h-[48px] py-3 px-4 bg-white hover:bg-stone-50 dark:bg-[#141a2b] dark:hover:bg-[#1b2338] text-stone-900 dark:text-white border border-stone-300 dark:border-white/15 font-semibold text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
                  id="admin-google-signin-btn"
                >
                  {isSigningIn ? (
                    <>
                      <div className="w-4 h-4 border-2 border-stone-600 dark:border-gray-300 border-t-transparent rounded-full animate-spin shrink-0" />
                      <span>Signing in with Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                      <span>Sign in with Google</span>
                    </>
                  )}
                </button>

                <p className="text-[11px] text-center text-stone-500 dark:text-gray-400 leading-relaxed">
                  Restricted to verified Salafiya Group administrator accounts. Your session stays signed in automatically.
                </p>
              </div>

              <div className="p-4 bg-[#FAF7F2] dark:bg-black/20 text-center border-t border-stone-200 dark:border-white/5">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-amber-800 dark:text-yellow-500/80 hover:text-amber-950 dark:hover:text-yellow-400 flex items-center gap-1.5 mx-auto transition-colors font-medium cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Public Website</span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* AUTHENTICATED ADMIN WORKSPACE */
            <motion.div
              key="workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Dashboard Header Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 dark:border-white/10 pb-6">
                <div className="text-left space-y-1">
                  <h1 className="font-serif text-3xl font-black text-stone-900 dark:text-white tracking-tight">
                    SGC Group Dashboard
                  </h1>
                  <p className="text-xs text-stone-600 dark:text-gray-400">
                    Live customer leads synced via Firebase Cloud Firestore with Excel/CSV exports and one-time Google Sheets Auto-Save.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={downloadConsolidatedSpreadsheet}
                    className="min-h-[40px] py-2 px-4 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-stone-950 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Excel (CSV)</span>
                  </button>

                  <button
                    type="button"
                    onClick={downloadJSONBackup}
                    className="min-h-[40px] py-2 px-3.5 bg-white hover:bg-stone-100 dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border border-stone-300 dark:border-white/10 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5 text-stone-500 dark:text-gray-400" />
                    <span>JSON Backup</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="min-h-[40px] py-2 px-3.5 bg-red-50/80 dark:bg-transparent hover:bg-red-100 dark:hover:bg-red-500/10 text-red-700 dark:text-red-400 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border border-red-200 dark:border-red-500/20 cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] py-2 px-3.5 bg-amber-500/10 hover:bg-amber-600 hover:text-white dark:bg-yellow-500/10 dark:hover:bg-yellow-500 text-amber-800 dark:text-yellow-500 dark:hover:text-stone-950 rounded-xl text-xs font-semibold transition-colors border border-amber-600/25 dark:border-yellow-500/25 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Site</span>
                  </button>
                </div>
              </div>

              {/* KPI Stats Grid (Single-Elevation, Tabular Numerals) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 flex items-center gap-4 text-left">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-800 dark:text-yellow-500 flex items-center justify-center border border-amber-600/20 dark:border-yellow-500/20 shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-stone-500 dark:text-gray-400 block">
                      Total Leads Logged
                    </span>
                    <h3 className="font-mono tabular-nums text-2xl font-black text-stone-900 dark:text-white mt-0.5">
                      {totalLeadsCount}
                    </h3>
                    <div className="text-[11px] text-stone-500 dark:text-gray-500 mt-0.5">
                      Cloud Firestore · All Divisions
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 flex items-center gap-4 text-left">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-stone-500 dark:text-gray-400 block">
                      Pending Follow-Up
                    </span>
                    <h3 className="font-mono tabular-nums text-2xl font-black text-amber-700 dark:text-amber-400 mt-0.5">
                      {pendingFollowUpCount}
                    </h3>
                    <div className="text-[11px] text-stone-500 dark:text-gray-500 mt-0.5">
                      New customer inquiries
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 flex items-center gap-4 text-left">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-600/20 dark:border-emerald-500/20 shrink-0">
                    <CheckCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-stone-500 dark:text-gray-400 block">
                      Auto-Saved to Sheet
                    </span>
                    <h3 className="font-mono tabular-nums text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {autoSavedSheetCount}
                    </h3>
                    <div className="text-[11px] text-stone-500 dark:text-gray-500 mt-0.5">
                      Of {instantGoldQuotes.length} Gold Quote leads
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 text-left flex flex-col justify-between">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-stone-600 dark:text-gray-300">
                      Divisions
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                      Cloud Live
                    </span>
                  </div>

                  <div className="space-y-1 mt-2 text-[11px] font-mono tabular-nums">
                    <div className="flex justify-between items-center">
                      <span className="text-amber-800 dark:text-yellow-500 font-semibold">SGC Gold</span>
                      <span className="text-stone-900 dark:text-white font-semibold">
                        {goldCount} ({totalLeadsCount > 0 ? Math.round((goldCount / totalLeadsCount) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Catering</span>
                      <span className="text-stone-900 dark:text-white font-semibold">
                        {cateringCount} ({totalLeadsCount > 0 ? Math.round((cateringCount / totalLeadsCount) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-indigo-700 dark:text-indigo-400 font-semibold">Real Estate</span>
                      <span className="text-stone-900 dark:text-white font-semibold">
                        {realEstateCount} ({totalLeadsCount > 0 ? Math.round((realEstateCount / totalLeadsCount) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-stone-500 dark:text-gray-400">General</span>
                      <span className="text-stone-900 dark:text-white font-semibold">
                        {generalCount} ({totalLeadsCount > 0 ? Math.round((generalCount / totalLeadsCount) * 100) : 0}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {feedbackMsg && (
                <div
                  className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs ${
                    feedbackMsg.type === 'error'
                      ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-300'
                      : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  <span>{feedbackMsg.text}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackMsg(null)}
                    className="font-bold hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* ONE-TIME SET-AND-FORGET GOOGLE SHEETS AUTO-SAVE BAR (Zero OAuth) */}
              <GoogleSheetsSyncHub />

              {/* 7-Day Lead Volume Chart */}
              <div className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 rounded-2xl p-5 text-left space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white">
                      7-Day Lead Volume
                    </h4>
                    <p className="text-xs text-stone-500 dark:text-gray-400">
                      Customer inquiries received daily across all SGC divisions
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-stone-600 dark:text-gray-400">
                    <span className="text-amber-800 dark:text-yellow-500 font-semibold">
                      Gold: {goldCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Catering: {cateringCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-indigo-700 dark:text-indigo-400 font-semibold">
                      Real Estate: {realEstateCount}
                    </span>
                  </div>
                </div>

                <div className="h-60 w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={isDark ? '#f59e0b' : '#b45309'} stopOpacity={0.22} />
                          <stop offset="95%" stopColor={isDark ? '#f59e0b' : '#b45309'} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={isDark ? '#1f2937' : '#d6d3d1'}
                        opacity={isDark ? 0.35 : 0.5}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        stroke={isDark ? '#6b7280' : '#78716c'}
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        dy={8}
                      />
                      <YAxis
                        stroke={isDark ? '#6b7280' : '#78716c'}
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        dx={-8}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#111525' : '#ffffff',
                          borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e7e5e4',
                          borderRadius: '12px',
                          color: isDark ? '#fff' : '#1c1917',
                          fontSize: '12px'
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="Total Leads"
                        stroke={isDark ? '#f59e0b' : '#b45309'}
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorLeads)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Search, Filter & Lead Table */}
              <div className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 rounded-2xl flex flex-col overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-white/10 bg-[#F3EDE2]/70 dark:bg-[#111525] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 dark:text-gray-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by customer name, phone, or inquiry..."
                      className="w-full min-h-[40px] bg-white dark:bg-black/40 border border-stone-300 dark:border-white/10 rounded-xl pl-10 pr-14 py-2 text-xs text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-gray-500 focus:outline-none focus:border-amber-600 dark:focus:border-yellow-500/50"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-900 dark:hover:text-white text-xs cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={divisionFilter}
                      onChange={(e) => setDivisionFilter(e.target.value)}
                      aria-label="Filter by division"
                      className="min-h-[38px] bg-white dark:bg-black/50 border border-stone-300 dark:border-white/10 rounded-lg text-xs text-stone-900 dark:text-white px-3 py-1.5 outline-none cursor-pointer"
                    >
                      <option value="all">All Divisions</option>
                      <option value="gold">SGC Gold</option>
                      <option value="catering">Salafiya Catering</option>
                      <option value="real_estate">Salafi Real Estate</option>
                      <option value="general">General SGC</option>
                    </select>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                      className="min-h-[38px] bg-white dark:bg-black/50 border border-stone-300 dark:border-white/10 rounded-lg text-xs text-stone-900 dark:text-white px-3 py-1.5 outline-none cursor-pointer"
                    >
                      <option value="all">All Statuses</option>
                      <option value="new">New Leads</option>
                      <option value="contacted">In Touch</option>
                      <option value="processed">Deal Closed</option>
                      <option value="declined">Archived</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label="Sort leads"
                      className="min-h-[38px] bg-white dark:bg-black/50 border border-stone-300 dark:border-white/10 rounded-lg text-xs text-stone-900 dark:text-white px-3 py-1.5 outline-none cursor-pointer"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="name-asc">Name (A–Z)</option>
                      <option value="name-desc">Name (Z–A)</option>
                    </select>

                    {(divisionFilter !== 'all' || statusFilter !== 'all' || searchQuery || sortBy !== 'newest') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setDivisionFilter('all');
                          setStatusFilter('all');
                          setSortBy('newest');
                        }}
                        className="min-h-[38px] px-3 py-1.5 text-xs bg-amber-500/15 hover:bg-amber-600 hover:text-white dark:bg-yellow-500/10 dark:hover:bg-yellow-500 dark:hover:text-stone-950 text-amber-800 dark:text-yellow-500 border border-amber-600/25 rounded-lg transition-colors font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Leads Table with Loading Skeleton & Empty State */}
                <div className="overflow-x-auto">
                  {isLoadingLeads && inquiries.length === 0 ? (
                    <div className="p-6 space-y-3">
                      {[1, 2, 3, 4].map((row) => (
                        <div
                          key={row}
                          className="h-12 w-full rounded-xl bg-stone-100 dark:bg-white/5 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : sortedFilteredInquiries.length > 0 ? (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF7F2] dark:bg-[#111525] border-b border-stone-200 dark:border-white/10 text-[11px] font-semibold text-stone-500 dark:text-gray-400">
                          <th className="px-5 py-3.5">Date</th>
                          <th className="px-5 py-3.5">Client</th>
                          <th className="px-5 py-3.5">Division</th>
                          <th className="px-5 py-3.5">Status</th>
                          <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200/80 dark:divide-white/5 text-xs">
                        {sortedFilteredInquiries.map((inq) => {
                          const division = getBusinessLabel(inq.businessSection);
                          const statusInfo = getStatusLabelAndStyles(inq.status);
                          const isConfirmingDelete = pendingDeleteId === inq.id;

                          return (
                            <tr
                              key={inq.id}
                              className="hover:bg-[#FAF7F2] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                              onClick={() => openInquiryInspector(inq)}
                            >
                              <td className="px-5 py-3.5 text-stone-600 dark:text-gray-400 font-mono tabular-nums whitespace-nowrap">
                                {inq.date}
                              </td>

                              <td className="px-5 py-3.5">
                                <div className="space-y-0.5">
                                  <div className="font-bold text-stone-900 dark:text-white">
                                    {inq.name}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500 dark:text-gray-400 font-mono tabular-nums">
                                    <span>{inq.phone}</span>
                                    {inq.city && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-sans">{inq.city}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-3.5 whitespace-nowrap">
                                <span className={`text-xs ${division.style}`}>{division.text}</span>
                              </td>

                              <td className="px-5 py-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-[11px] font-semibold px-2.5 py-1 border rounded-lg whitespace-nowrap ${statusInfo.color}`}
                                  >
                                    {statusInfo.text}
                                  </span>
                                  {isInstantGoldQuoteLead(inq) && inq.syncedToSheets && (
                                    <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-medium">
                                      Sheet saved
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td
                                className="px-5 py-3.5 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {isConfirmingDelete ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteInquiry(inq.id);
                                        setPendingDeleteId(null);
                                        setFeedbackMsg({
                                          type: 'success',
                                          text: `Deleted lead for ${inq.name}.`
                                        });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteId(null)}
                                      className="px-2 py-1 rounded-lg bg-stone-200 dark:bg-white/10 text-stone-700 dark:text-gray-300 font-semibold text-[11px] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openInquiryInspector(inq)}
                                      className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/5 hover:bg-amber-500 hover:text-stone-950 font-semibold text-xs text-stone-700 dark:text-gray-300 transition-colors cursor-pointer border border-stone-200 dark:border-white/10"
                                    >
                                      Inspect
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteId(inq.id)}
                                      aria-label={`Delete lead for ${inq.name}`}
                                      className="p-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 hover:bg-red-600 text-red-600 dark:text-red-400 hover:text-white transition-colors border border-red-200 dark:border-red-500/15 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="py-14 px-4 text-center space-y-2">
                      <h4 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
                        {totalLeadsCount === 0 ? 'No Leads Recorded Yet' : 'No Matching Leads'}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-gray-400 max-w-sm mx-auto leading-relaxed">
                        {totalLeadsCount === 0
                          ? 'New submissions from your SGC Gold, Catering, and Real Estate forms will appear here automatically in real time.'
                          : 'Try clearing your search query or switching the division and status filters.'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="px-5 py-3 bg-[#F3EDE2]/60 dark:bg-[#111525] border-t border-stone-200 dark:border-white/10 text-xs text-stone-600 dark:text-gray-400 flex flex-col sm:flex-row justify-between items-center gap-2">
                  <span className="font-mono tabular-nums">
                    Showing {sortedFilteredInquiries.length} of {totalLeadsCount} leads
                  </span>
                  <span>Click any row to update follow-up status and save private notes</span>
                </div>
              </div>

              {/* Optional Diagnostics & FormBold Email Relay */}
              <details className="group bg-white dark:bg-[#0c0f1a] border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                <summary className="list-none flex items-center justify-between p-4 cursor-pointer hover:bg-[#FAF7F2] dark:hover:bg-white/[0.02] transition-colors select-none">
                  <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-gray-300">
                    <Settings className="w-4 h-4 text-stone-500 dark:text-gray-400" />
                    <span>Cloud Diagnostics &amp; FormBold Email Relay (Optional)</span>
                  </div>
                  <span className="text-stone-500 dark:text-gray-500 group-open:rotate-180 transition-transform text-xs">
                    ▼
                  </span>
                </summary>

                <div className="p-5 border-t border-stone-200 dark:border-white/10 space-y-5 bg-[#FAF7F2]/60 dark:bg-black/15">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-gray-200">
                      <HardDrive className="w-4 h-4 text-amber-700 dark:text-yellow-500" />
                      <span>Cloud Connection Health</span>
                    </div>
                    <button
                      type="button"
                      onClick={runDiagnostics}
                      disabled={isTestingRtdb}
                      className="px-3 py-1.5 bg-white dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 font-semibold text-amber-800 dark:text-yellow-500 text-xs border border-stone-300 dark:border-white/10 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isTestingRtdb ? 'animate-spin' : ''}`} />
                      <span>Run Check</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {rtdbTests.map((t, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-white dark:bg-[#101424] rounded-xl border border-stone-200 dark:border-white/10 space-y-1.5 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-stone-900 dark:text-white">
                            {t.region}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                            {t.status === 'success' ? 'Active' : 'Ready'}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 dark:text-gray-400 leading-relaxed">
                          {t.details}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* FormBold Email Relay */}
                  <div className="bg-white dark:bg-[#101424] border border-stone-200 dark:border-white/10 rounded-xl p-4 space-y-3 text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-white">
                        <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        <span>FormBold Email Relay</span>
                      </div>
                      <a
                        href="https://formbold.com"
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-700 dark:text-blue-400 hover:underline font-medium"
                      >
                        Open FormBold &rarr;
                      </a>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={formBoldInput}
                        onChange={(e) => setFormBoldInput(e.target.value)}
                        placeholder="Enter FormBold Form ID (e.g. 9Qx1M)"
                        className="flex-1 bg-[#FAF7F2] dark:bg-black/40 border border-stone-300 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-stone-900 dark:text-white font-mono outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAndTestFormBold}
                        disabled={isTestingFormBold}
                        className="px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-700 dark:text-blue-400 border border-blue-600/30 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCw className={`w-3.5 h-3.5 ${isTestingFormBold ? 'animate-spin' : ''}`} />
                        <span>{isTestingFormBold ? 'Testing...' : 'Save & Test'}</span>
                      </button>
                    </div>

                    {formBoldStatus.message && (
                      <div
                        className={`text-xs px-3 py-2 rounded-lg border ${
                          formBoldStatus.state === 'success'
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/20'
                            : formBoldStatus.state === 'error'
                            ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/20'
                            : 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/20'
                        }`}
                      >
                        {formBoldStatus.message}
                      </div>
                    )}
                  </div>
                </div>
              </details>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Detailed Lead Inspector Modal */}
      <AnimatePresence>
        {selectedInquiry && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-center items-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedInquiry(null)}
              className="absolute inset-0 bg-stone-950/60 dark:bg-[#060608]/90 backdrop-blur-md cursor-pointer"
            />

            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0d101a] border border-stone-200 dark:border-white/15 shadow-2xl rounded-2xl z-10 flex flex-col overflow-hidden max-h-[90vh] text-left"
            >
              <div className="p-5 border-b border-stone-200 dark:border-white/10 flex items-center justify-between bg-[#F3EDE2] dark:bg-[#111525]">
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-5 h-5 text-amber-700 dark:text-yellow-500 shrink-0" />
                  <div>
                    <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
                      Lead Details
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-stone-500 dark:text-gray-400">
                      {selectedInquiry.id} · {selectedInquiry.date}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  aria-label="Close lead details"
                  className="p-2 rounded-full bg-stone-200/70 dark:bg-white/5 text-stone-600 dark:text-gray-400 hover:text-stone-950 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 p-5 sm:p-6 space-y-5 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#FAF7F2] dark:bg-black/25 p-4 rounded-xl border border-stone-200 dark:border-white/10 space-y-2.5">
                    <span className="text-xs font-semibold text-stone-500 dark:text-gray-400 block">
                      Client Information
                    </span>
                    <div className="space-y-2">
                      <div>
                        <span className="text-[11px] text-stone-500 dark:text-gray-500 block">Name</span>
                        <div className="text-sm font-bold text-stone-900 dark:text-white">
                          {selectedInquiry.name}
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-500 dark:text-gray-500 block">Phone</span>
                        <a
                          href={`tel:${selectedInquiry.phone}`}
                          className="text-xs font-bold text-amber-800 dark:text-yellow-500 hover:underline flex items-center gap-1.5 font-mono tabular-nums mt-0.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{selectedInquiry.phone}</span>
                        </a>
                      </div>
                      {selectedInquiry.email && (
                        <div>
                          <span className="text-[11px] text-stone-500 dark:text-gray-500 block">Email / Source</span>
                          <span className="text-xs text-stone-700 dark:text-gray-300 font-mono">
                            {selectedInquiry.email}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#FAF7F2] dark:bg-black/25 p-4 rounded-xl border border-stone-200 dark:border-white/10 space-y-3 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-stone-500 dark:text-gray-400 block">
                        Division &amp; Storage
                      </span>
                      <div className="mt-2">
                        <span className={`text-sm ${getBusinessLabel(selectedInquiry.businessSection).style}`}>
                          {getBusinessLabel(selectedInquiry.businessSection).text}
                        </span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-stone-200 dark:border-white/10 space-y-1">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCheck className="w-4 h-4 shrink-0" />
                        <span>Synced in Cloud Firestore</span>
                      </span>
                      {isInstantGoldQuoteLead(selectedInquiry) && (
                        <span className="text-[11px] text-stone-500 dark:text-gray-400 block">
                          Google Sheet Auto-Save: {selectedInquiry.syncedToSheets ? 'Recorded' : 'Not configured when submitted'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-stone-600 dark:text-gray-400 block">
                    Customer Requirements
                  </span>
                  <div className="bg-[#FAF7F2] dark:bg-[#0b0e1a] rounded-xl p-4 text-xs text-stone-800 dark:text-gray-200 border border-stone-200 dark:border-white/10 leading-relaxed whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-stone-600 dark:text-gray-400 block">
                    Follow-Up Status
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'new', label: 'New Lead' },
                      { id: 'contacted', label: 'In Touch' },
                      { id: 'processed', label: 'Deal Closed' },
                      { id: 'declined', label: 'Archived' }
                    ].map((st) => {
                      const active = (selectedInquiry.status || 'new') === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleUpdateInquiryField(selectedInquiry.id, { status: st.id })}
                          className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500 dark:bg-yellow-500 border-amber-500 text-stone-950'
                              : 'bg-[#FAF7F2] dark:bg-white/5 border-stone-200 dark:border-white/10 text-stone-700 dark:text-gray-300 hover:border-amber-500/50'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600 dark:text-gray-400 block">
                    Private Admin Notes
                  </label>
                  <textarea
                    value={adminNotesText}
                    onChange={(e) => setAdminNotesText(e.target.value)}
                    placeholder="Record call outcomes, quotes given, or follow-up dates..."
                    rows={3}
                    className="w-full bg-[#FAF7F2] dark:bg-black/40 border border-stone-300 dark:border-white/10 rounded-xl p-3.5 text-xs text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-gray-600 focus:outline-none focus:border-amber-600 dark:focus:border-yellow-500/50 leading-relaxed"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={saveAdminNotesOfInquiry}
                      className="min-h-[38px] py-1.5 px-3.5 bg-stone-900 hover:bg-stone-800 dark:bg-yellow-500 dark:hover:bg-yellow-400 text-white dark:text-stone-950 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Notes</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#F3EDE2] dark:bg-[#111525] border-t border-stone-200 dark:border-white/10 flex flex-wrap gap-2.5 justify-between items-center">
                <button
                  type="button"
                  onClick={() => downloadSingleCustomerReport(selectedInquiry)}
                  className="min-h-[38px] py-2 px-3.5 bg-white dark:bg-[#0d101a] hover:bg-stone-100 dark:hover:bg-white/5 text-stone-700 dark:text-gray-200 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 border border-stone-300 dark:border-white/10 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-700 dark:text-yellow-500" />
                  <span>Download Report (.txt)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="min-h-[38px] py-2 px-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-stone-950 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

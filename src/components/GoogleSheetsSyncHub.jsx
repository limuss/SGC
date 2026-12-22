import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileSpreadsheet,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Plus,
  Link2,
  Unlink,
  Zap,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  LogOut,
  Send
} from 'lucide-react';
import {
  initGoogleSheetsAuth,
  signInWithGoogleSheets,
  clearGoogleSheetsAccessToken,
  formatGoogleAuthError,
  logoutUser
} from '../lib/firestorePlaceholder';
import {
  GOLD_SHEET_TITLE,
  GOLD_SHEET_HEADERS,
  SGC_GOLD_APPS_SCRIPT_CODE,
  isInstantGoldQuoteLead,
  createGoldLeadsSpreadsheet,
  appendGoldLeadsToSpreadsheet,
  getSpreadsheetMetadata,
  getLinkedGoldSheet,
  saveLinkedGoldSheet,
  clearLinkedGoldSheet,
  parseSpreadsheetId,
  getGoogleSheetsWebhookUrl,
  setGoogleSheetsWebhookUrl,
  isValidAppsScriptUrl,
  sendTestGoldLeadToWebhook
} from '../lib/googleSheets';

export default function GoogleSheetsSyncHub({ inquiries = [], onMarkLeadsSynced }) {
  // Google Workspace OAuth auth state (token strictly kept in memory)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState(null);

  // Linked "SGC Gold Leads" Google Spreadsheet metadata
  const [linkedSheet, setLinkedSheet] = useState(() => getLinkedGoldSheet());
  const [showLinkExisting, setShowLinkExisting] = useState(false);
  const [existingSheetInput, setExistingSheetInput] = useState('');
  const [isSheetBusy, setIsSheetBusy] = useState(false);
  const [sheetFeedback, setSheetFeedback] = useState(null);

  // Explicit user confirmation modal state (mandatory before any Google Sheets write/create)
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Auto-Push Apps Script Webhook state
  const [webhookUrlInput, setWebhookUrlInput] = useState(() => getGoogleSheetsWebhookUrl());
  const [savedWebhookUrl, setSavedWebhookUrl] = useState(() => getGoogleSheetsWebhookUrl());
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [webhookFeedback, setWebhookFeedback] = useState(null);
  const [showScriptGuide, setShowScriptGuide] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Initialize Firebase Auth + in-memory Google Sheets token listener
  useEffect(() => {
    const unsubscribe = initGoogleSheetsAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Strictly scope to SGC Gold Instant Quote form leads
  const instantGoldLeads = useMemo(
    () => (Array.isArray(inquiries) ? inquiries.filter(isInstantGoldQuoteLead) : []),
    [inquiries]
  );

  const pendingGoldLeads = useMemo(
    () => instantGoldLeads.filter((inq) => !inq.syncedToSheets),
    [instantGoldLeads]
  );

  const syncedGoldLeadsCount = instantGoldLeads.length - pendingGoldLeads.length;

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setSheetFeedback(null);
    try {
      const result = await signInWithGoogleSheets();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.warn('[GoogleSheetsSyncHub] Sign-in error:', err?.code || err?.message);
      setAuthNotice(formatGoogleAuthError(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logoutUser();
    setGoogleUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setSheetFeedback(null);
  };

  const handleAuthExpired = () => {
    clearGoogleSheetsAccessToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google Sheets session expired. Please sign in with Google again to continue.');
  };

  // Link an existing spreadsheet (read-only metadata check)
  const handleLinkExistingSheet = async (e) => {
    e.preventDefault();
    if (!accessToken) {
      handleAuthExpired();
      return;
    }

    const spreadsheetId = parseSpreadsheetId(existingSheetInput);
    if (!spreadsheetId) {
      setSheetFeedback({
        type: 'error',
        text: 'Please enter a valid Google Sheets URL or Spreadsheet ID.'
      });
      return;
    }

    setIsSheetBusy(true);
    setSheetFeedback(null);
    try {
      const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
      saveLinkedGoldSheet(meta);
      setLinkedSheet(getLinkedGoldSheet());
      setExistingSheetInput('');
      setShowLinkExisting(false);
      setSheetFeedback({
        type: 'success',
        text: `Linked spreadsheet "${meta.spreadsheetTitle}" (tab: ${meta.sheetTitle}).`
      });
    } catch (err) {
      if (err?.code === 'AUTH_EXPIRED' || err?.status === 401) {
        handleAuthExpired();
      } else {
        setSheetFeedback({
          type: 'error',
          text: 'Could not access that spreadsheet. Verify the URL/ID and make sure your Google account has edit access.'
        });
      }
    } finally {
      setIsSheetBusy(false);
    }
  };

  // Open mandatory confirmation modal before creating a new Google Sheet
  const requestCreateGoldSheet = () => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    setConfirmDialog({
      action: 'create',
      title: `Create "${GOLD_SHEET_TITLE}" Google Sheet?`,
      description: `This will create a new Google Spreadsheet titled "${GOLD_SHEET_TITLE}" in your Google account (${googleUser?.email || 'connected account'}) and write the ${GOLD_SHEET_HEADERS.length} SGC Gold Instant Quote column headers into row 1.`,
      confirmLabel: 'Confirm & Create Sheet'
    });
  };

  // Open mandatory confirmation modal before appending pending leads to Google Sheets
  const requestSyncPendingLeads = () => {
    if (!accessToken) {
      handleAuthExpired();
      return;
    }
    if (!linkedSheet?.spreadsheetId) {
      setSheetFeedback({
        type: 'warning',
        text: 'Create or link your SGC Gold Leads spreadsheet first.'
      });
      return;
    }
    if (pendingGoldLeads.length === 0) {
      setSheetFeedback({
        type: 'info',
        text: 'All SGC Gold Instant Quote leads are already synced to Google Sheets.'
      });
      return;
    }

    setConfirmDialog({
      action: 'sync',
      title: `Append ${pendingGoldLeads.length} Lead${pendingGoldLeads.length === 1 ? '' : 's'} to Google Sheets?`,
      description: `This will write ${pendingGoldLeads.length} unsynced SGC Gold Instant Quote lead${pendingGoldLeads.length === 1 ? '' : 's'} as new rows into "${linkedSheet.spreadsheetTitle}" (tab: ${linkedSheet.sheetTitle}).`,
      leadPreview: pendingGoldLeads.slice(0, 5),
      extraCount: Math.max(0, pendingGoldLeads.length - 5),
      confirmLabel: `Confirm & Sync ${pendingGoldLeads.length} Row${pendingGoldLeads.length === 1 ? '' : 's'}`
    });
  };

  // Execute the confirmed Google Sheets write/create operation
  const handleConfirmSheetAction = async () => {
    if (!confirmDialog || !accessToken) {
      setConfirmDialog(null);
      if (!accessToken) handleAuthExpired();
      return;
    }

    const action = confirmDialog.action;
    setConfirmDialog(null);
    setIsSheetBusy(true);
    setSheetFeedback(null);

    try {
      if (action === 'create') {
        const created = await createGoldLeadsSpreadsheet(accessToken);
        saveLinkedGoldSheet(created);
        setLinkedSheet(getLinkedGoldSheet());
        setSheetFeedback({
          type: 'success',
          text: `Created "${created.spreadsheetTitle}" (tab: ${created.sheetTitle}) with all ${GOLD_SHEET_HEADERS.length} Gold Quote columns.`
        });
      } else if (action === 'sync') {
        const leadsToSync = [...pendingGoldLeads];
        const result = await appendGoldLeadsToSpreadsheet(
          accessToken,
          linkedSheet.spreadsheetId,
          leadsToSync
        );

        // Refresh linked tab title in case user renamed tab inside Google Sheets
        saveLinkedGoldSheet({
          ...linkedSheet,
          spreadsheetTitle: result.spreadsheetTitle || linkedSheet.spreadsheetTitle,
          spreadsheetUrl: result.spreadsheetUrl || linkedSheet.spreadsheetUrl,
          sheetTitle: result.sheetTitle || linkedSheet.sheetTitle
        });
        setLinkedSheet(getLinkedGoldSheet());

        // Mark synced leads in parent state & Supabase
        if (onMarkLeadsSynced) {
          await onMarkLeadsSynced(leadsToSync.map((l) => l.id));
        }

        setSheetFeedback({
          type: 'success',
          text: `Synced ${result.appendedCount} SGC Gold Instant Quote lead${result.appendedCount === 1 ? '' : 's'} into "${result.spreadsheetTitle}" (${result.sheetTitle}).`
        });
      }
    } catch (err) {
      console.error('[GoogleSheetsSyncHub] Sheets API action error:', err);
      if (err?.code === 'AUTH_EXPIRED' || err?.status === 401) {
        handleAuthExpired();
      } else {
        setSheetFeedback({
          type: 'error',
          text: err?.message || 'Google Sheets operation failed. Please verify permissions and retry.'
        });
      }
    } finally {
      setIsSheetBusy(false);
    }
  };

  const handleUnlinkSheet = () => {
    clearLinkedGoldSheet();
    setLinkedSheet(null);
    setSheetFeedback({
      type: 'info',
      text: 'Spreadsheet unlinked from this dashboard (your Google Sheet file was not deleted).'
    });
  };

  // Auto-Push Webhook handlers
  const handleSaveWebhookUrl = () => {
    const clean = webhookUrlInput.trim();
    if (!clean) {
      setGoogleSheetsWebhookUrl('');
      setSavedWebhookUrl('');
      setWebhookFeedback({
        type: 'info',
        text: 'Webhook URL cleared. Instant auto-push is paused until a Web App URL is saved.'
      });
      return;
    }

    if (!isValidAppsScriptUrl(clean)) {
      setWebhookFeedback({
        type: 'error',
        text: 'Invalid URL format. Paste a Google Apps Script Web App URL starting with https://script.google.com/macros/s/ and ending in /exec.'
      });
      return;
    }

    setGoogleSheetsWebhookUrl(clean);
    setSavedWebhookUrl(clean);
    setWebhookFeedback({
      type: 'success',
      text: 'Auto-push webhook URL saved! Every new SGC Gold Instant Quote submission will push straight to your Google Sheet.'
    });
  };

  const handleTestWebhook = async () => {
    const clean = webhookUrlInput.trim();
    if (!isValidAppsScriptUrl(clean)) {
      setWebhookFeedback({
        type: 'error',
        text: 'Enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec) before testing.'
      });
      return;
    }

    setGoogleSheetsWebhookUrl(clean);
    setSavedWebhookUrl(clean);
    setIsTestingWebhook(true);
    setWebhookFeedback(null);

    const res = await sendTestGoldLeadToWebhook(clean);
    setIsTestingWebhook(false);
    setWebhookFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success
        ? 'Test lead row sent! Check your "SGC Gold Leads" Google Sheet to confirm the new row appeared.'
        : res.message
    });
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(SGC_GOLD_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setWebhookFeedback({
        type: 'warning',
        text: 'Clipboard copy was blocked. Please expand the script block and copy manually.'
      });
    }
  };

  const isWebhookConfigured = isValidAppsScriptUrl(savedWebhookUrl);

  return (
    <div className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-emerald-500/20 rounded-2xl p-5 sm:p-6 shadow-sm dark:shadow-none text-left space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-white/5 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-600/20 dark:border-emerald-500/25 shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-lg font-black text-stone-900 dark:text-white">
                SGC Gold Instant Quote &rarr; Google Sheets
              </h3>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-800 dark:text-yellow-400 border border-amber-600/20 dark:border-yellow-500/25">
                Instant Quote Form Only
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-gray-400 mt-0.5">
              Sync gold valuation and pledged-loan quotes directly into your <strong>{GOLD_SHEET_TITLE}</strong> spreadsheet via Google Sign-In and live auto-push webhook.
            </p>
          </div>
        </div>

        {/* Live Instant Gold Quote Lead Counters */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-white/[0.03] border border-stone-200 dark:border-white/10 text-center">
            <span className="block text-[9px] uppercase font-bold tracking-wider text-stone-500 dark:text-gray-400">
              Gold Quotes
            </span>
            <span className="text-sm font-black font-mono text-stone-900 dark:text-white">
              {instantGoldLeads.length}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-center">
            <span className="block text-[9px] uppercase font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
              In Sheet
            </span>
            <span className="text-sm font-black font-mono text-emerald-700 dark:text-emerald-400">
              {syncedGoldLeadsCount}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-center">
            <span className="block text-[9px] uppercase font-bold tracking-wider text-amber-800 dark:text-amber-400">
              Pending
            </span>
            <span className="text-sm font-black font-mono text-amber-800 dark:text-amber-400">
              {pendingGoldLeads.length}
            </span>
          </div>
        </div>
      </div>

      {/* Dual-Mode Grid: Left = Google Sheets OAuth Sync, Right = Real-Time Auto-Push Webhook */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LEFT PANEL: Admin Google Sign-In & Sheet Sync */}
        <div className="bg-[#FAF7F2] dark:bg-[#090c16] border border-stone-200 dark:border-white/10 rounded-xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-white flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>1. Admin Google Sheets Sync</span>
              </span>
              {!needsAuth && googleUser && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-600/20">
                  CONNECTED
                </span>
              )}
            </div>

            {isCheckingAuth ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-stone-500 dark:text-gray-400">
                <RefreshCw className="w-5 h-5 animate-spin text-amber-700 dark:text-yellow-500" />
                <span>Checking Google Sheets connection...</span>
              </div>
            ) : needsAuth ? (
              /* Signed-Out Connect Screen */
              <div className="space-y-4 py-2">
                <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed">
                  Connect your Google account with <strong>Google Sheets</strong> permission to automatically create your new <strong>{GOLD_SHEET_TITLE}</strong> spreadsheet and push pending Instant Gold Quote leads in one click.
                </p>

                {authNotice && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-300 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authNotice}</span>
                    </div>
                    {typeof window !== 'undefined' && window.self !== window.top && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open App in New Tab to Sign In</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Official-style Sign in with Google Button */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isLoggingIn}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-white hover:bg-stone-50 dark:bg-[#131314] dark:hover:bg-[#1f1f21] text-[#1f1f1f] dark:text-[#e3e3e3] border border-[#747775] dark:border-[#8e918f] rounded-lg px-4 py-2.5 text-sm font-medium shadow-xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isLoggingIn ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-stone-600 dark:text-gray-300" />
                    ) : (
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-5 h-5 shrink-0 block"
                      >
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
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    )}
                    <span>{isLoggingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                  </button>

                  {typeof window !== 'undefined' && window.self !== window.top && !authNotice && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-400 underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in full tab</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              /* Signed-In Connected Workspace */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-white/[0.03] border border-stone-200 dark:border-white/10 text-xs">
                  <div className="truncate">
                    <span className="text-stone-500 dark:text-gray-400">Signed in as </span>
                    <strong className="text-stone-900 dark:text-white font-mono">
                      {googleUser?.email}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignOut}
                    className="text-[11px] text-stone-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 flex items-center gap-1 shrink-0 cursor-pointer"
                    title="Disconnect Google Sheets account"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>

                {!linkedSheet ? (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={requestCreateGoldSheet}
                      disabled={isSheetBusy}
                      className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      {isSheetBusy ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      <span>Create &ldquo;{GOLD_SHEET_TITLE}&rdquo; Google Sheet</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowLinkExisting((v) => !v)}
                      className="text-xs text-stone-600 hover:text-amber-800 dark:text-gray-400 dark:hover:text-yellow-400 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        {showLinkExisting
                          ? 'Hide existing sheet linker'
                          : 'Already created it? Link by URL or Sheet ID'}
                      </span>
                    </button>

                    {showLinkExisting && (
                      <form onSubmit={handleLinkExistingSheet} className="flex gap-2">
                        <input
                          type="text"
                          value={existingSheetInput}
                          onChange={(e) => setExistingSheetInput(e.target.value)}
                          placeholder="Paste Google Sheet URL or ID..."
                          className="flex-1 bg-white dark:bg-black/40 border border-stone-300 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-stone-900 dark:text-white font-mono focus:outline-none focus:border-emerald-600"
                        />
                        <button
                          type="submit"
                          disabled={isSheetBusy}
                          className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-white/10 dark:hover:bg-white/20 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Link
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Linked Sheet Info Card */}
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#111525] border border-emerald-600/25 dark:border-emerald-500/25 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                            Linked Spreadsheet
                          </span>
                          <p className="text-sm font-bold text-stone-900 dark:text-white truncate">
                            {linkedSheet.spreadsheetTitle}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-gray-400 font-mono">
                            Tab: {linkedSheet.sheetTitle}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={linkedSheet.spreadsheetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold flex items-center gap-1"
                          >
                            <span>Open Sheet</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={handleUnlinkSheet}
                            className="p-1.5 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Unlink spreadsheet"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sync Action Button or Real Empty State */}
                    {pendingGoldLeads.length > 0 ? (
                      <button
                        type="button"
                        onClick={requestSyncPendingLeads}
                        disabled={isSheetBusy}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`w-4 h-4 ${isSheetBusy ? 'animate-spin' : ''}`} />
                        <span>
                          {isSheetBusy
                            ? 'Syncing to Google Sheets...'
                            : `Sync ${pendingGoldLeads.length} Pending Gold Quote${pendingGoldLeads.length === 1 ? '' : 's'} to Sheet`}
                        </span>
                      </button>
                    ) : (
                      <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/5 border border-emerald-200 dark:border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {instantGoldLeads.length === 0
                            ? 'No SGC Gold Instant Quote submissions yet. New submissions will appear here ready to sync.'
                            : `All ${instantGoldLeads.length} SGC Gold Instant Quote leads are up to date in your Google Sheet.`}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {sheetFeedback && (
                  <div
                    className={`p-3 rounded-lg text-xs border flex items-start gap-2 ${
                      sheetFeedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                        : sheetFeedback.type === 'error'
                        ? 'bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300 border-red-200 dark:border-red-500/25'
                        : 'bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
                    }`}
                  >
                    {sheetFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{sheetFeedback.text}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Real-Time Auto-Push Webhook (Apps Script) */}
        <div className="bg-[#FAF7F2] dark:bg-[#090c16] border border-stone-200 dark:border-white/10 rounded-xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-white flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-700 dark:text-yellow-500" />
                <span>2. Real-Time Auto-Push Webhook</span>
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  isWebhookConfigured
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-600/20'
                    : 'bg-amber-500/10 text-amber-800 dark:text-yellow-400 border-amber-600/20'
                }`}
              >
                {isWebhookConfigured ? 'AUTO-PUSH ON' : 'SETUP NEEDED'}
              </span>
            </div>

            <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed">
              Automatically appends every public visitor&apos;s Instant Gold Quote submission to your <strong>{GOLD_SHEET_TITLE}</strong> sheet in real time—even when you aren&apos;t signed in to the Admin Portal.
            </p>

            {/* Webhook URL Input & Actions */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-gray-400 block">
                Google Apps Script Web App URL
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={webhookUrlInput}
                  onChange={(e) => setWebhookUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 bg-white dark:bg-black/40 border border-stone-300 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-stone-900 dark:text-white font-mono placeholder-stone-400 dark:placeholder-gray-600 focus:outline-none focus:border-amber-600 dark:focus:border-yellow-500"
                />
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveWebhookUrl}
                    className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-white/10 dark:hover:bg-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={handleTestWebhook}
                    disabled={isTestingWebhook}
                    className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-yellow-400 border border-amber-600/30 dark:border-yellow-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    {isTestingWebhook ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Test Row</span>
                  </button>
                </div>
              </div>
            </div>

            {webhookFeedback && (
              <div
                className={`p-3 rounded-lg text-xs border flex items-start gap-2 ${
                  webhookFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                    : webhookFeedback.type === 'error'
                    ? 'bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300 border-red-200 dark:border-red-500/25'
                    : 'bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
                }`}
              >
                {webhookFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{webhookFeedback.text}</span>
              </div>
            )}

            {/* Collapsible 4-Step Apps Script Guide + One-Click Copy */}
            <div className="border border-stone-200 dark:border-white/10 rounded-xl bg-white dark:bg-[#101424] overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => setShowScriptGuide((v) => !v)}
                  className="text-xs font-bold text-stone-800 dark:text-gray-200 flex items-center gap-1.5 cursor-pointer"
                >
                  {showScriptGuide ? (
                    <ChevronUp className="w-4 h-4 text-stone-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-stone-500" />
                  )}
                  <span>Apps Script Code &amp; 4-Step Setup</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="px-2.5 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 dark:text-yellow-400 border border-amber-600/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedScript ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Script</span>
                    </>
                  )}
                </button>
              </div>

              {showScriptGuide && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-stone-200 dark:border-white/5 space-y-3 text-[11px] text-stone-600 dark:text-gray-300">
                  <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                    <li>
                      Open your <strong>{GOLD_SHEET_TITLE}</strong> spreadsheet (create it on the left panel first, or open an existing sheet).
                    </li>
                    <li>
                      Click <strong>Extensions &rarr; Apps Script</strong>, replace the default code with the copied script, and press <strong>Save</strong>.
                    </li>
                    <li>
                      Click <strong>Deploy &rarr; New deployment &rarr; Web app</strong>, choose <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>, then click <strong>Deploy</strong>.
                    </li>
                    <li>
                      Paste the generated <code className="font-mono text-amber-800 dark:text-yellow-400">.../exec</code> URL above and click <strong>Test Row</strong>. For production traffic from all customer phones, also set <code className="font-mono text-amber-800 dark:text-yellow-400">VITE_GOOGLE_SHEETS_WEBHOOK_URL</code> in your environment.
                    </li>
                  </ol>

                  <pre className="max-h-44 overflow-auto p-3 rounded-lg bg-stone-900 text-stone-100 text-[10px] font-mono leading-relaxed">
                    {SGC_GOLD_APPS_SCRIPT_CODE}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MANDATORY CONFIRMATION DIALOG FOR GOOGLE SHEETS CREATE / WRITE OPERATIONS */}
      <AnimatePresence>
        {confirmDialog && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-950/60 dark:bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-yellow-500/30 rounded-2xl shadow-2xl overflow-hidden text-left"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-800 dark:text-yellow-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif text-lg font-black text-stone-900 dark:text-white">
                      {confirmDialog.title}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-gray-300 leading-relaxed">
                      {confirmDialog.description}
                    </p>
                  </div>
                </div>

                {confirmDialog.leadPreview && confirmDialog.leadPreview.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-white/[0.03] border border-stone-200 dark:border-white/10 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-gray-400 block">
                      Leads to be appended:
                    </span>
                    <ul className="space-y-1 text-xs text-stone-800 dark:text-gray-200">
                      {confirmDialog.leadPreview.map((lead) => (
                        <li key={lead.id} className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{lead.name}</span>
                          <span className="font-mono text-[11px] text-stone-500 dark:text-gray-400 shrink-0">
                            {lead.phone}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {confirmDialog.extraCount > 0 && (
                      <p className="text-[11px] text-stone-500 dark:text-gray-400 pt-1">
                        + {confirmDialog.extraCount} more lead{confirmDialog.extraCount === 1 ? '' : 's'}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => setConfirmDialog(null)}
                    className="px-4 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-white/5 dark:hover:bg-white/10 text-stone-700 dark:text-gray-300 text-xs font-bold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSheetAction}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer transition-colors shadow-sm"
                  >
                    {confirmDialog.confirmLabel}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Send,
  Pause,
  Play,
  Pencil,
  Save
} from 'lucide-react';
import {
  getSheetsWebhookSetting,
  saveSheetsWebhookSetting
} from '../lib/firestorePlaceholder';
import {
  SGC_GOLD_APPS_SCRIPT_CODE,
  isValidAppsScriptUrl,
  sendTestGoldLeadToWebhook
} from '../lib/googleSheets';

export default function GoogleSheetsSyncHub() {
  const [isLoading, setIsLoading] = useState(true);
  const [savedUrl, setSavedUrl] = useState('');
  const [isEnabled, setIsEnabled] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showScriptGuide, setShowScriptGuide] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    let active = true;
    getSheetsWebhookSetting(true)
      .then((setting) => {
        if (!active) return;
        const url = setting?.webhookUrl || '';
        const enabled = Boolean(setting?.enabled && url);
        setSavedUrl(url);
        setUrlInput(url);
        setIsEnabled(enabled);
        setIsEditing(!url);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const trimmed = urlInput.trim();

    if (!trimmed) {
      setIsSaving(true);
      try {
        await saveSheetsWebhookSetting({ webhookUrl: '', enabled: false });
        setSavedUrl('');
        setIsEnabled(false);
        setIsEditing(true);
        setFeedback({ type: 'info', text: 'Google Sheets Auto-Save URL cleared.' });
      } catch (err) {
        setFeedback({ type: 'error', text: err?.message || 'Could not clear Auto-Save URL.' });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (!isValidAppsScriptUrl(trimmed)) {
      setFeedback({
        type: 'error',
        text: 'Please paste a valid Google Apps Script Web App URL starting with https://script.google.com/macros/s/ and ending in /exec.'
      });
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveSheetsWebhookSetting({ webhookUrl: trimmed, enabled: true });
      setSavedUrl(saved.webhookUrl);
      setUrlInput(saved.webhookUrl);
      setIsEnabled(saved.enabled);
      setIsEditing(false);
      setFeedback({
        type: 'success',
        text: 'Saved globally to Cloud Firestore. Every future SGC Gold Instant Quote will automatically append to your Google Sheet without signing in again.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not save Auto-Save URL. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async () => {
    if (!savedUrl) return;
    setFeedback(null);
    setIsSaving(true);
    try {
      const nextEnabled = !isEnabled;
      const saved = await saveSheetsWebhookSetting({ webhookUrl: savedUrl, enabled: nextEnabled });
      setIsEnabled(saved.enabled);
      setFeedback({
        type: 'info',
        text: saved.enabled
          ? 'Google Sheets Auto-Save resumed for all incoming SGC Gold quotes.'
          : 'Google Sheets Auto-Save paused. Leads will still save to Cloud Firestore.'
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update Auto-Save status.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestRow = async () => {
    const targetUrl = (isEditing ? urlInput : savedUrl).trim();
    setFeedback(null);
    setIsTesting(true);
    const res = await sendTestGoldLeadToWebhook(targetUrl);
    setIsTesting(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success
        ? 'Test row sent! Check your Google Sheet — you should see a new "SGC Gold Test Lead" row.'
        : res.message
    });
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(SGC_GOLD_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not copy automatically. Select the code inside the guide and copy manually.'
      });
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 rounded-2xl p-4 animate-pulse">
        <div className="h-5 w-64 bg-stone-200 dark:bg-white/10 rounded" />
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0e111d] border border-stone-200 dark:border-white/10 rounded-2xl p-5 text-left space-y-4">
      {/* Top Row: Calm Status Bar + Compact Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isEnabled && savedUrl
                ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                : 'bg-[#FAF7F2] dark:bg-white/5 text-amber-800 dark:text-yellow-500 border-stone-200 dark:border-white/10'
            }`}
          >
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="font-serif text-base font-bold text-stone-900 dark:text-white">
                Google Sheets One-Time Auto-Save
              </h3>
              <span aria-hidden="true" className="text-stone-400 dark:text-gray-600">·</span>
              <span
                className={`text-xs font-mono font-semibold ${
                  isEnabled && savedUrl
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : savedUrl
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-stone-500 dark:text-gray-400'
                }`}
              >
                {isEnabled && savedUrl ? 'Auto-Save Active' : savedUrl ? 'Paused' : 'Not Configured'}
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-gray-400">
              {isEnabled && savedUrl
                ? 'Every new SGC Gold Instant Quote is automatically recorded in your Google Sheet in the background—no sign-in or reconnecting needed.'
                : 'Paste your Google Apps Script Web App URL once to record every future SGC Gold Instant Quote automatically forever.'}
            </p>
          </div>
        </div>

        {savedUrl && !isEditing && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTestRow}
              disabled={isTesting}
              className="min-h-[38px] px-3 py-1.5 bg-[#FAF7F2] hover:bg-stone-100 dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-gray-200 border border-stone-300 dark:border-white/10 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isTesting ? 'Sending...' : 'Test Row'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={isSaving}
              className="min-h-[38px] px-3 py-1.5 bg-[#FAF7F2] hover:bg-stone-100 dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-gray-200 border border-stone-300 dark:border-white/10 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {isEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isEnabled ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUrlInput(savedUrl);
                setIsEditing(true);
                setFeedback(null);
              }}
              className="min-h-[38px] px-3 py-1.5 bg-[#FAF7F2] hover:bg-stone-100 dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-gray-200 border border-stone-300 dark:border-white/10 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit URL</span>
            </button>
          </div>
        )}
      </div>

      {/* Feedback Notice */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-start gap-2 leading-relaxed ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25 text-emerald-800 dark:text-emerald-300'
              : feedback.type === 'error'
              ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-400'
              : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25 text-amber-900 dark:text-amber-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* One-Time Setup / Edit Form */}
      {isEditing && (
        <div className="pt-2 border-t border-stone-200/80 dark:border-white/10 space-y-3">
          <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-2.5">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="flex-1 min-h-[42px] bg-[#FAF7F2] dark:bg-black/40 border border-stone-300 dark:border-white/10 focus:border-amber-600 dark:focus:border-yellow-500/60 rounded-xl px-3.5 py-2 text-xs text-stone-900 dark:text-white font-mono outline-none"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[42px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-stone-950 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save One-Time URL'}</span>
              </button>
              <button
                type="button"
                onClick={handleTestRow}
                disabled={isTesting || !urlInput.trim()}
                className="min-h-[42px] px-3.5 py-2 bg-[#FAF7F2] hover:bg-stone-100 dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-gray-200 border border-stone-300 dark:border-white/10 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isTesting ? 'Testing...' : 'Send Test Row'}</span>
              </button>
              {savedUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput(savedUrl);
                    setIsEditing(false);
                    setFeedback(null);
                  }}
                  className="min-h-[42px] px-3 py-2 text-xs font-semibold text-stone-600 dark:text-gray-400 hover:text-stone-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Collapsible 1-Minute Setup Guide */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowScriptGuide((prev) => !prev)}
              className="text-xs font-semibold text-amber-800 dark:text-yellow-500 hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              {showScriptGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              <span>{showScriptGuide ? 'Hide 1-Minute Setup Script' : 'Need a Google Sheet URL? Show 1-Minute Setup Script'}</span>
            </button>

            {showScriptGuide && (
              <div className="mt-3 p-4 rounded-xl bg-[#FAF7F2] dark:bg-black/30 border border-stone-200 dark:border-white/10 space-y-3">
                <ol className="text-xs text-stone-700 dark:text-gray-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Open your <strong>SGC Gold Leads</strong> Google Sheet and click <strong>Extensions &rarr; Apps Script</strong>.</li>
                  <li>Copy the script below, paste it into the editor, and click <strong>Save</strong>.</li>
                  <li>Click <strong>Deploy &rarr; New deployment &rarr; Web app</strong>, set <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>, then click <strong>Deploy</strong>.</li>
                  <li>Paste the generated Web App URL (ending in <code className="font-mono">/exec</code>) above and click <strong>Save One-Time URL</strong>.</li>
                </ol>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="px-3 py-1.5 bg-white dark:bg-white/10 hover:bg-stone-100 dark:hover:bg-white/15 border border-stone-300 dark:border-white/10 rounded-lg text-xs font-semibold text-stone-800 dark:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'Copied Script!' : 'Copy Apps Script Code'}</span>
                  </button>
                </div>

                <pre className="p-3 rounded-lg bg-stone-900 text-stone-100 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                  {SGC_GOLD_APPS_SCRIPT_CODE}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * One-Time Set-and-Forget Google Sheets Auto-Save Service (Apps Script Webhook)
 *
 * Uses zero Google OAuth permissions and never requires reconnecting.
 * The admin saves their Google Apps Script Web App URL once in Cloud Firestore,
 * and every SGC Gold Instant Quote submission automatically appends a row in the background.
 */

import { getSheetsWebhookSetting } from './firestorePlaceholder';

export const GOLD_SHEET_HEADERS = [
  'Inquiry ID',
  'Date & Time (IST)',
  'Full Name',
  'Mobile / WhatsApp',
  'Service Requested',
  'Estimated Gold Weight',
  'Pledged Lender / Bank',
  'Approx Loan Due',
  'Preferred Branch',
  'Notes / Summary',
  'Lead Status'
];

/**
 * Determine whether an inquiry originated from the SGC Gold Instant Quote Form.
 */
export function isInstantGoldQuoteLead(inq) {
  if (!inq) return false;
  if (inq.source === 'Instant Gold Lead Modal') return true;
  if (
    inq.businessSection === 'gold' &&
    typeof inq.message === 'string' &&
    inq.message.includes('[Instant Lead Form]')
  ) {
    return true;
  }
  return false;
}

/**
 * Normalize an SGC Gold Instant Quote lead into structured 11-column fields.
 */
export function normalizeGoldQuoteLead(inq) {
  const msg = typeof inq.message === 'string' ? inq.message : '';

  const extractField = (regex) => {
    const match = msg.match(regex);
    return match && match[1] ? match[1].trim() : '';
  };

  const service =
    inq.service ||
    extractField(/Service:\s*([^.]+)\./i) ||
    'SGC Gold Consultation';
  const goldWeight =
    inq.goldWeight ||
    extractField(/Est\.\s*Weight:\s*([^.]+)\./i) ||
    '—';
  const lender =
    inq.lender ||
    extractField(/Lender:\s*([^.]+)\./i) ||
    '—';
  const loanAmount =
    inq.loanAmount ||
    extractField(/Approx Loan Due:\s*([^.]+)\./i) ||
    '—';
  const preferredBranch =
    inq.city ||
    inq.location ||
    extractField(/Preferred Location:\s*([^.]+)\./i) ||
    '—';
  const customerNote =
    inq.notes ||
    extractField(/Customer Note:\s*"([^"]+)"/i) ||
    msg ||
    '—';

  return {
    id: inq.id || `inq-${Date.now()}`,
    date:
      inq.date ||
      new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
    name: inq.name || 'Anonymous Visitor',
    phone: inq.phone || 'Not provided',
    service,
    goldWeight,
    lender,
    loanAmount,
    preferredBranch,
    notes: customerNote,
    status: inq.status || 'new'
  };
}

/**
 * Validate that a URL is a genuine Google Apps Script Web App /exec endpoint.
 */
export function isValidAppsScriptUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec(\?.*)?$/i.test(url.trim());
}

/**
 * Push an SGC Gold Instant Quote submission directly to the saved Apps Script Auto-Save URL.
 * Uses keepalive: true and text/plain CORS simple request so mobile redirects never cancel saves.
 */
export async function pushGoldLeadToSheetsWebhook(leadData, overrideUrl) {
  let webhookUrl = (overrideUrl || '').trim();

  if (!webhookUrl) {
    const setting = await getSheetsWebhookSetting();
    if (!setting?.enabled || !setting?.webhookUrl) {
      return {
        skipped: true,
        success: false,
        message: 'Google Sheets Auto-Save URL is not enabled.'
      };
    }
    webhookUrl = setting.webhookUrl.trim();
  }

  if (!isValidAppsScriptUrl(webhookUrl)) {
    return {
      skipped: true,
      success: false,
      message: 'Configured Google Sheets Auto-Save URL is invalid.'
    };
  }

  const normalized = normalizeGoldQuoteLead(leadData);
  const payload = {
    inquiryId: normalized.id,
    date: normalized.date,
    name: normalized.name,
    phone: normalized.phone,
    service: normalized.service,
    goldWeight: normalized.goldWeight,
    lender: normalized.lender,
    loanAmount: normalized.loanAmount,
    preferredBranch: normalized.preferredBranch,
    notes: normalized.notes,
    status: normalized.status
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      return {
        success: true,
        message: 'Lead automatically recorded in your Google Sheet.'
      };
    }

    return {
      success: false,
      message: `Apps Script returned HTTP ${res.status}. Verify deployment access is set to "Anyone".`
    };
  } catch (err) {
    // Fallback to no-cors dispatch when Apps Script redirect omits CORS headers
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });
      return {
        success: true,
        opaque: true,
        message: 'Lead dispatched to your Google Sheet Auto-Save URL.'
      };
    } catch (fallbackErr) {
      console.error('[GoogleSheets Auto-Save] Dispatch failed:', err, fallbackErr);
      return {
        success: false,
        message: fallbackErr?.message || 'Network error pushing to Google Sheets Auto-Save URL.'
      };
    }
  }
}

/**
 * Send a diagnostic test row to verify a Google Apps Script Web App URL.
 */
export async function sendTestGoldLeadToWebhook(webhookUrl) {
  const targetUrl = (webhookUrl || '').trim();
  if (!isValidAppsScriptUrl(targetUrl)) {
    return {
      success: false,
      message: 'Enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).'
    };
  }

  return pushGoldLeadToSheetsWebhook(
    {
      id: `test-${Date.now()}`,
      name: 'SGC Gold Test Lead',
      phone: '+91 91863 76081',
      service: 'Pledged Gold Loan Settlement & Bank Release',
      goldWeight: '25g',
      lender: 'Muthoot Finance',
      loanAmount: '₹1,00,000',
      city: 'Chandigarh',
      notes: 'One-time Auto-Save connection test from SGC Admin Dashboard',
      status: 'test'
    },
    targetUrl
  );
}

/**
 * Copy-ready Google Apps Script code matching the exact 11 columns of "SGC Gold Leads".
 */
export const SGC_GOLD_APPS_SCRIPT_CODE = `// SGC Gold Instant Quote -> Google Sheets One-Time Auto-Save Script
// 1. Open your Google Sheet -> Extensions -> Apps Script
// 2. Replace any code with this script and click Save
// 3. Click Deploy -> New deployment -> Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 4. Copy the Web App URL (ending in /exec) and paste it once in SGC Admin Dashboard.

var HEADERS = [
  'Inquiry ID',
  'Date & Time (IST)',
  'Full Name',
  'Mobile / WhatsApp',
  'Service Requested',
  'Estimated Gold Weight',
  'Pledged Lender / Bank',
  'Approx Loan Due',
  'Preferred Branch',
  'Notes / Summary',
  'Lead Status'
];

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }

    var data = JSON.parse(e.postData.contents || '{}');

    // Prevent duplicate rows if the same Inquiry ID was already recorded
    if (data.inquiryId && sheet.getLastRow() > 1) {
      var existingIds = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < existingIds.length; i++) {
        if (String(existingIds[i][0]) === String(data.inquiryId)) {
          return ContentService
            .createTextOutput(JSON.stringify({ status: 'duplicate_skipped' }))
            .setMimeType(ContentService.MimeType.JSON);
        }
      }
    }

    sheet.appendRow([
      data.inquiryId || '',
      data.date || new Date().toLocaleString('en-IN'),
      data.name || '',
      data.phone || '',
      data.service || '',
      data.goldWeight || '',
      data.lender || '',
      data.loanAmount || '',
      data.preferredBranch || '',
      data.notes || '',
      data.status || 'new'
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

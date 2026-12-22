/**
 * Google Sheets Integration Service for SGC Gold Instant Quote Form
 *
 * Supports dual sync:
 * 1) Admin Portal Google Sheets API v4 (OAuth via Firebase Google Sign-In)
 * 2) Public Visitor Real-Time Auto-Push via Google Apps Script Web App Webhook
 *
 * Strictly scoped to leads originating from the SGC Gold Instant Quote Modal.
 */

export const GOLD_SHEET_TITLE = 'SGC Gold Leads';
export const GOLD_SHEET_DEFAULT_TAB = 'Instant Gold Quotes';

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

const LINKED_SHEET_STORAGE_KEY = 'sgc_gold_linked_sheet';
const WEBHOOK_URL_STORAGE_KEY = 'sgc_gold_sheets_webhook_url';

/**
 * Determine whether an inquiry record originated from the SGC Gold Instant Quote Form.
 * Works both for live in-memory leads and historical leads fetched back from Supabase.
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
 * Extract structured gold appraisal attributes from a lead record,
 * falling back to parsing the constructed [Instant Lead Form] summary string
 * when records are hydrated from Supabase.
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
 * Convert a normalized Instant Gold Quote lead to an 11-column spreadsheet row.
 */
export function goldLeadToSheetRow(inq) {
  const n = normalizeGoldQuoteLead(inq);
  return [
    n.id,
    n.date,
    n.name,
    n.phone,
    n.service,
    n.goldWeight,
    n.lender,
    n.loanAmount,
    n.preferredBranch,
    n.notes,
    n.status
  ];
}

/**
 * Escape a sheet tab title for A1 notation (handles spaces and single quotes).
 */
function formatSheetRange(sheetTitle, cellRange) {
  const safeTitle = String(sheetTitle || GOLD_SHEET_DEFAULT_TAB).replace(/'/g, "''");
  return `'${safeTitle}'!${cellRange}`;
}

/**
 * Throw a structured error so callers can detect 401 token expiration cleanly.
 */
async function handleSheetsApiError(response, fallbackMsg) {
  const errText = await response.text().catch(() => '');
  const error = new Error(fallbackMsg + (errText ? `: ${errText}` : ` (HTTP ${response.status})`));
  error.status = response.status;
  if (response.status === 401) {
    error.code = 'AUTH_EXPIRED';
  }
  throw error;
}

/**
 * Dynamically fetch spreadsheet title and actual first sheet tab title
 * (never assumes the tab is hardcoded to "Sheet1").
 */
export async function getSpreadsheetMetadata(accessToken, spreadsheetId) {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  if (!response.ok) {
    await handleSheetsApiError(response, 'Unable to read Google Spreadsheet metadata');
  }

  const data = await response.json();
  const firstSheet = data.sheets && data.sheets[0] && data.sheets[0].properties;
  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    spreadsheetTitle: data.properties?.title || GOLD_SHEET_TITLE,
    sheetId: firstSheet?.sheetId ?? 0,
    sheetTitle: firstSheet?.title || GOLD_SHEET_DEFAULT_TAB
  };
}

/**
 * Creates a brand-new "SGC Gold Leads" Google Spreadsheet, detects its actual first tab name,
 * writes the 11 Instant Gold Quote column headers, and styles/freezes row 1.
 */
export async function createGoldLeadsSpreadsheet(accessToken) {
  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      properties: {
        title: GOLD_SHEET_TITLE
      },
      sheets: [
        {
          properties: {
            title: GOLD_SHEET_DEFAULT_TAB,
            gridProperties: {
              frozenRowCount: 1
            }
          }
        }
      ]
    })
  });

  if (!response.ok) {
    await handleSheetsApiError(response, 'Google Sheets creation failed');
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;
  const spreadsheetUrl =
    data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
  const firstSheetProps = data.sheets && data.sheets[0] && data.sheets[0].properties;
  const sheetTitle = firstSheetProps?.title || GOLD_SHEET_DEFAULT_TAB;
  const sheetId = firstSheetProps?.sheetId ?? 0;

  // Write the 11-column header row to the dynamically resolved tab
  await setupGoldSpreadsheetHeaders(accessToken, spreadsheetId, sheetTitle);

  // Apply clean bold header styling (non-fatal if formatting fails)
  try {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          requests: [
            {
              repeatCell: {
                range: {
                  sheetId,
                  startRowIndex: 0,
                  endRowIndex: 1,
                  startColumnIndex: 0,
                  endColumnIndex: GOLD_SHEET_HEADERS.length
                },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: { red: 0.96, green: 0.92, blue: 0.82 },
                    textFormat: {
                      bold: true,
                      foregroundColor: { red: 0.16, green: 0.12, blue: 0.08 }
                    }
                  }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
              }
            }
          ]
        })
      }
    );
  } catch (styleErr) {
    console.warn('[GoogleSheets] Header styling skipped:', styleErr);
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
    spreadsheetTitle: data.properties?.title || GOLD_SHEET_TITLE,
    sheetTitle
  };
}

/**
 * Writes the 11 Instant Gold Quote column headers into row 1 of the given sheet tab.
 */
export async function setupGoldSpreadsheetHeaders(accessToken, spreadsheetId, sheetTitle) {
  const range = encodeURIComponent(formatSheetRange(sheetTitle, 'A1:K1'));
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        values: [GOLD_SHEET_HEADERS]
      })
    }
  );

  if (!response.ok) {
    await handleSheetsApiError(response, 'Failed to write headers to Google Sheet');
  }
}

/**
 * Ensures the target sheet tab has headers in row 1, then appends Instant Gold Quote rows.
 */
export async function appendGoldLeadsToSpreadsheet(accessToken, spreadsheetId, leads) {
  if (!Array.isArray(leads) || leads.length === 0) {
    return { appendedCount: 0 };
  }

  // Always inspect spreadsheet metadata first to avoid hardcoding "Sheet1"
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const sheetTitle = meta.sheetTitle;

  // Check if row 1 already has headers; initialize if empty
  const headerRange = encodeURIComponent(formatSheetRange(sheetTitle, 'A1:K1'));
  const headerCheckRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${headerRange}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  if (!headerCheckRes.ok) {
    await handleSheetsApiError(headerCheckRes, 'Unable to check header row in Google Sheet');
  }

  const headerData = await headerCheckRes.json();
  if (!headerData.values || headerData.values.length === 0) {
    await setupGoldSpreadsheetHeaders(accessToken, spreadsheetId, sheetTitle);
  }

  const rows = leads.map(goldLeadToSheetRow);
  const appendRange = encodeURIComponent(formatSheetRange(sheetTitle, 'A:K'));

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        values: rows
      })
    }
  );

  if (!response.ok) {
    await handleSheetsApiError(response, 'Failed to append leads to Google Sheet');
  }

  return {
    appendedCount: rows.length,
    sheetTitle,
    spreadsheetTitle: meta.spreadsheetTitle,
    spreadsheetUrl: meta.spreadsheetUrl
  };
}

/**
 * Persist linked spreadsheet metadata (ID, URL, title, tab name) — never stores OAuth tokens.
 */
export function getLinkedGoldSheet() {
  try {
    const raw = localStorage.getItem(LINKED_SHEET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.spreadsheetId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLinkedGoldSheet(sheetMeta) {
  try {
    if (!sheetMeta || !sheetMeta.spreadsheetId) {
      localStorage.removeItem(LINKED_SHEET_STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      LINKED_SHEET_STORAGE_KEY,
      JSON.stringify({
        spreadsheetId: sheetMeta.spreadsheetId,
        spreadsheetUrl:
          sheetMeta.spreadsheetUrl ||
          `https://docs.google.com/spreadsheets/d/${sheetMeta.spreadsheetId}/edit`,
        spreadsheetTitle: sheetMeta.spreadsheetTitle || GOLD_SHEET_TITLE,
        sheetTitle: sheetMeta.sheetTitle || GOLD_SHEET_DEFAULT_TAB,
        linkedAt: new Date().toISOString()
      })
    );
  } catch (err) {
    console.warn('[GoogleSheets] Could not save linked sheet metadata:', err);
  }
}

export function clearLinkedGoldSheet() {
  try {
    localStorage.removeItem(LINKED_SHEET_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Extract a Google Spreadsheet ID from either a full Sheets URL or raw ID string.
 */
export function parseSpreadsheetId(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  return trimmed;
}

// ============================================================================
// REAL-TIME AUTO-PUSH WEBHOOK (GOOGLE APPS SCRIPT WEB APP)
// ============================================================================

/**
 * Retrieve active Google Apps Script Web App URL.
 * Priority: Admin-saved URL in localStorage > VITE_GOOGLE_SHEETS_WEBHOOK_URL env var.
 */
export function getGoogleSheetsWebhookUrl() {
  try {
    const localUrl = localStorage.getItem(WEBHOOK_URL_STORAGE_KEY);
    if (localUrl && localUrl.trim()) {
      return localUrl.trim();
    }
  } catch {
    // ignore
  }

  const envUrl = import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim();
  }

  return '';
}

export function setGoogleSheetsWebhookUrl(url) {
  try {
    const clean = (url || '').trim();
    if (!clean) {
      localStorage.removeItem(WEBHOOK_URL_STORAGE_KEY);
    } else {
      localStorage.setItem(WEBHOOK_URL_STORAGE_KEY, clean);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate that a URL looks like a deployed Google Apps Script Web App URL.
 */
export function isValidAppsScriptUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec/i.test(url.trim());
}

/**
 * Push an SGC Gold Instant Quote submission directly to the configured Apps Script webhook.
 * Uses text/plain CORS simple request so public visitors never hit CORS preflight errors.
 */
export async function pushGoldLeadToSheetsWebhook(leadData, overrideUrl) {
  const webhookUrl = (overrideUrl || getGoogleSheetsWebhookUrl()).trim();
  if (!webhookUrl) {
    return { skipped: true, success: false, message: 'No Google Sheets webhook URL configured.' };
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
        message: 'Lead automatically pushed to SGC Gold Leads Google Sheet.'
      };
    }

    return {
      success: false,
      message: `Webhook returned HTTP ${res.status}. Verify Web App deployment access is set to "Anyone".`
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
        message: 'Lead dispatched to Google Sheets webhook.'
      };
    } catch (fallbackErr) {
      console.error('[GoogleSheets Webhook] Dispatch failed:', err, fallbackErr);
      return {
        success: false,
        message: fallbackErr?.message || 'Network error pushing to Google Sheets webhook.'
      };
    }
  }
}

/**
 * Send a diagnostic test row to the Apps Script Web App URL.
 */
export async function sendTestGoldLeadToWebhook(webhookUrl) {
  const targetUrl = (webhookUrl || getGoogleSheetsWebhookUrl()).trim();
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
      notes: 'Automated connection test from SGC Admin Portal',
      status: 'test'
    },
    targetUrl
  );
}

/**
 * Copy-ready Google Apps Script code matching the exact 11 columns of "SGC Gold Leads".
 */
export const SGC_GOLD_APPS_SCRIPT_CODE = `// SGC Gold Instant Quote -> Google Sheets Auto-Push Webhook
// Paste inside Extensions -> Apps Script in your "SGC Gold Leads" Google Sheet,
// then click Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.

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

    // Prevent duplicate rows if the same Inquiry ID was already synced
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

// Preserve backwards-compatible export aliases in case any legacy callers reference them
export const createLeadsSpreadsheet = createGoldLeadsSpreadsheet;
export const appendInquiriesToSpreadsheet = appendGoldLeadsToSpreadsheet;

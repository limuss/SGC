import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://lbqetridworfclomkoph.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Srd-jlUUD_U_Ta_UOhJF_Q_m7jpvnoh';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

// Circuit-breaker state so unreachable/paused Supabase projects fall back cleanly to local storage
let supabaseAvailable = true;

export function isSupabaseAvailable() {
  return supabaseAvailable;
}

function isNetworkFailure(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('networkerror') ||
    msg.includes('failed to fetch') ||
    msg.includes('load failed') ||
    msg.includes('network request failed') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('abort')
  );
}

function handleSupabaseError(operation, err) {
  if (isNetworkFailure(err)) {
    supabaseAvailable = false;
    console.warn(`[Supabase SDK] Cloud endpoint unreachable during ${operation}; continuing with local storage & Google Sheets sync.`);
  } else {
    console.warn(`[Supabase SDK] ${operation} skipped:`, err?.message || err);
  }
}

// Helper to map DB snake_case structure to client camelCase
export function mapFromSupabase(row) {
  if (!row) return null;
  return {
    id: row.id,
    date: row.date,
    name: row.name,
    email: row.email,
    phone: row.phone,
    businessSection: row.business_section,
    message: row.message,
    status: row.status || 'new',
    adminNotes: row.admin_notes || '',
    syncedToSheets: row.synced_to_sheets,
    syncedToDatabase: row.synced_to_database,
    createdAt: row.created_at ? { seconds: Math.floor(new Date(row.created_at).getTime() / 1000) } : null
  };
}

// Helper to map client camelCase to DB snake_case
export function mapToSupabase(data) {
  if (!data) return null;
  const mapped = {};
  if (data.id !== undefined) mapped.id = data.id;
  if (data.date !== undefined) mapped.date = data.date;
  if (data.name !== undefined) mapped.name = data.name;
  if (data.email !== undefined) mapped.email = data.email;
  if (data.phone !== undefined) mapped.phone = data.phone;
  if (data.businessSection !== undefined) mapped.business_section = data.businessSection;
  if (data.message !== undefined) mapped.message = data.message;
  if (data.status !== undefined) mapped.status = data.status;
  if (data.adminNotes !== undefined) mapped.admin_notes = data.adminNotes;
  if (data.syncedToSheets !== undefined) mapped.synced_to_sheets = data.syncedToSheets;
  if (data.syncedToDatabase !== undefined) mapped.synced_to_database = data.syncedToDatabase;
  return mapped;
}

/**
 * Fetch all inquiries from Supabase (returns null when unreachable so caller keeps local cache)
 */
export async function fetchSupabaseInquiries() {
  if (!supabaseAvailable) return null;
  try {
    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      handleSupabaseError('fetch', error);
      return null;
    }
    supabaseAvailable = true;
    return (data || []).map(mapFromSupabase);
  } catch (err) {
    handleSupabaseError('fetch', err);
    return null;
  }
}

/**
 * Save a new inquiry to Supabase
 */
export async function saveInquiryToSupabase(inquiryData) {
  if (!supabaseAvailable) return null;
  try {
    const dbPayload = mapToSupabase({
      ...inquiryData,
      status: inquiryData.status || 'new',
      adminNotes: inquiryData.adminNotes || '',
      syncedToDatabase: true
    });

    const { data, error } = await supabase
      .from('inquiries')
      .insert([dbPayload])
      .select();

    if (error) {
      handleSupabaseError('insert', error);
      return null;
    }
    supabaseAvailable = true;
    return data && data[0] ? mapFromSupabase(data[0]) : null;
  } catch (err) {
    handleSupabaseError('insert', err);
    return null;
  }
}

/**
 * Update an inquiry's status, adminNotes or other fields
 */
export async function updateInquiryInSupabase(id, updatedFields) {
  if (!supabaseAvailable) return false;
  try {
    const dbPayload = mapToSupabase(updatedFields);
    const { error } = await supabase
      .from('inquiries')
      .update(dbPayload)
      .eq('id', id)
      .select();

    if (error) {
      handleSupabaseError('update', error);
      return false;
    }
    supabaseAvailable = true;
    return true;
  } catch (err) {
    handleSupabaseError('update', err);
    return false;
  }
}

/**
 * Delete an inquiry from Supabase
 */
export async function deleteInquiryFromSupabase(id) {
  if (!supabaseAvailable) return false;
  try {
    const { error } = await supabase
      .from('inquiries')
      .delete()
      .eq('id', id);

    if (error) {
      handleSupabaseError('delete', error);
      return false;
    }
    supabaseAvailable = true;
    return true;
  } catch (err) {
    handleSupabaseError('delete', err);
    return false;
  }
}

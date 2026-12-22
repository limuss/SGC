# Firestore Security Specification (SGC Admin & Lead Vault)

## 1. Data Invariants
1. **Strict PII Protection (`/inquiries/{inquiryId}`)**: Customer names, phone numbers, email addresses, loan balances, and messages are sensitive PII. Unauthenticated users and non-admin authenticated users MUST NEVER be able to `get`, `list`, `update`, or `delete` any inquiry document.
2. **Public Validated Lead Creation**: Any website visitor may `create` a new inquiry document at `/inquiries/{inquiryId}` ONLY if:
   - `inquiryId` matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and equals `request.resource.data.id`.
   - `status` is strictly initialized to `'new'`.
   - `adminNotes` is absent or empty on creation.
   - `createdAt == request.time` and `updatedAt == request.time`.
   - Only allowlisted schema keys exist and every string satisfies its `maxLength` bound.
3. **Verified SGC Admin Allowlist**: Only authenticated users with `request.auth.token.email_verified == true` and an email in the 4 approved SGC Gmail accounts (`salafimubashirlone@gmail.com`, `salafiyagroupodcompanies@gmail.com`, `salafiyagroupofcompanies@gmail.com`, `muslimnazirlonekmr@gmail.com`) may read, list, update, or delete inquiries, or write `settings/sheetsWebhook`.
4. **Immutable Fields on Update**: `id` and `createdAt` can never be mutated after creation; `updatedAt` must equal `request.time`; updates are restricted to explicit allowlisted fields (`status`, `adminNotes`, `syncedToSheets`, `updatedAt`).
5. **Global One-Time Auto-Save Setting (`/settings/sheetsWebhook`)**: Public visitors may `get` only the single document `settings/sheetsWebhook` (no collection `list`) so their browser can dispatch gold quote leads to the configured Apps Script URL. Only verified SGC admins can `create`, `update`, or `delete` this document, and `webhookUrl` must either be empty or match `^https://script\.google\.com/macros/s/[a-zA-Z0-9_-]+/exec$`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated PII Read (`get`)**: Anonymous visitor reads `/inquiries/inq-123` -> DENIED.
2. **Unauthenticated PII Scrape (`list`)**: Anonymous visitor queries `/inquiries` -> DENIED.
3. **Non-Admin Authenticated Scrape (`list`)**: Random Gmail user (`attacker@gmail.com`) queries `/inquiries` -> DENIED.
4. **Unverified Admin Email Spoof**: User with admin email string but `email_verified: false` reads `/inquiries` -> DENIED.
5. **Shadow Field Injection on Lead Create**: Visitor creates `/inquiries/inq-999` with extra field `isAdmin: true` -> DENIED.
6. **Status Manipulation on Lead Create**: Visitor creates `/inquiries/inq-999` with `status: "processed"` -> DENIED.
7. **Forged Timestamp on Lead Create**: Visitor creates `/inquiries/inq-999` with backdated `createdAt` != `request.time` -> DENIED.
8. **Resource Poisoning / Oversized Payload**: Visitor creates `/inquiries/inq-999` with a 10KB `message` or 500-char `inquiryId` -> DENIED.
9. **Unauthorized Lead Tampering (`update`)**: Non-admin attempts to update `adminNotes` or `status` on `/inquiries/inq-123` -> DENIED.
10. **Immutable Field Overwrite (`update`)**: Admin attempts to change `createdAt` or `id` during an update -> DENIED.
11. **Unauthorized Webhook Hijack**: Non-admin attempts to overwrite `/settings/sheetsWebhook` with an attacker URL -> DENIED.
12. **Malicious Webhook Scheme**: Admin attempts to save `javascript:alert(1)` or `http://evil.com/steal` into `/settings/sheetsWebhook` -> DENIED.

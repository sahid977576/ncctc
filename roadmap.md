# HisabBook roadmap

## Done
- Database with roles, contractor isolation, wage-rate history, payment ledger with reversals, activity log, plan limits, OTP login codes, WhatsApp message/delivery inbox, verified sessions, and `public.files` metadata table
- Website: iOS 26/27 Sky Blue Liquid Glass redesign with jelly animations, anti-flash theme/language loading, public pages, contractor / worker / super admin dashboards
- Work Register fixes (scoped cache keys, Period Balance clarity, Current Rate label, ID column sorting), project-wise bonus/adjustment cost inclusion, safer attendance correction approvals, pagination on expenses & worker payments, explicit attendance insert/update respecting column-level Postgres grants
- Team members management UI (`/app/team`) with WhatsApp mobile number field, bulk worker CSV/TSV import with preview & duplicate detection, global `⌘K` quick search, printable bilingual payment receipts, installable PWA manifest & service worker, JSON account data export, Super Admin plan editor (`/admin/plans`) & system activity log (`/admin/audit`)
- Two-step OTP sign-in on website & Expo mobile app (`expo/`):
  - Contractors: email + password → 6-digit email OTP via Resend (`no-reply@help.smaile.in`)
  - Super Admin: email + password → 6-digit WhatsApp OTP via WhatsApp Business (`+91 74883 15530` → admin `+91 89183 86575`, email fallback on failure)
  - Workers & Staff (`team_member`): registered mobile number only → 6-digit WhatsApp OTP (no password)
  - Account confirmation & password reset emails via Resend; public REST auth endpoints under `/api/public/auth/*` for the Expo phone app; `verified_sessions` enforcement on both web and mobile
- Expo Android/mobile app (`expo/`): Sky Blue Liquid Glass UI, floating iOS-style capsule tab bar, OTP sign-in, role dashboards for Contractor, Worker, and Super Admin, app icon & Google Play feature graphic (`expo/assets/play/feature-graphic.png`)
- Razorpay monthly autopay for paid plans (Settings → Plan), webhook at `/api/public/razorpay-webhook`; Super Admin email allowlist

## Open (later turns)
- Awaiting owner approval (audit of 1 Jan 2027): staff created with a sign-in and password by the contractor (password only, no code); staff permissions enforced in the database and on pages; unique, validated worker/staff phone numbers; worker login status and archive; deactivated workers lose access at once; Super Admin contractor deletion that erases everything, with impact summary; Super Admin staff/worker account lists and account check screen
- Google Drive image/file upload & download handlers backed by `public.files` (wire using Lovable's connected Google Drive connector secret & gateway URL inside Lovable)
- Live end-to-end verification of real OTP sends (Resend + WhatsApp Business) and Razorpay Plan checkout (confirm real live plan pricing before charging customers)
- Paid plan purchase inside the phone app (website only for now)
- DB trigger enforcement for `max_workers` / `max_projects` on status reactivation (requires Lovable migration in `drizzle/`)
- `overtime_hours` column on `attendance_corrections` and reversal support on `work_adjustments` (requires Lovable migration in `drizzle/`)
- QR check-in / check-out attendance with supervisor verification and optional location
- Worker photo uploads (once Google Drive storage endpoint is connected), announcements, renewal reminders
- Super Admin website content editing
- Account deletion flow

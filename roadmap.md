# HisabBook roadmap

## Done
- Database with roles, contractor isolation, wage-rate history, payment ledger with reversals, activity log, plan limits
- Website: iOS 26/27 Sky Blue Liquid Glass redesign with jelly animations, anti-flash theme/language loading, public pages, sign-in, contractor / worker / super admin dashboards
- Work Register fixes (scoped cache keys, Period Balance clarity, Current Rate label, ID column sorting), project-wise bonus/adjustment cost inclusion, safer attendance correction approvals, pagination on expenses & worker payments
- Team members management UI (`/app/team`), bulk worker CSV/TSV import with preview & duplicate detection, global `⌘K` quick search, printable bilingual payment receipts, installable PWA manifest & service worker, JSON account data export, Super Admin plan editor (`/admin/plans`) & system activity log (`/admin/audit`)
- Expo Android/mobile app (`expo/`): Sky Blue Liquid Glass UI, auth (contractor email, worker login ID, signup, forgot password), and role dashboards for Contractor, Worker, and Super Admin

- Razorpay monthly autopay for paid plans (Settings → Plan), webhook at /api/public/razorpay-webhook; Super Admin email allowlist

## Open (later turns)
- Paid plan purchase inside the phone app (website only for now)
- DB trigger enforcement for `max_workers` / `max_projects` on status reactivation (requires Lovable migration in `drizzle/`)
- `overtime_hours` column on `attendance_corrections` and reversal support on `work_adjustments` (requires Lovable migration in `drizzle/`)
- QR check-in / check-out attendance with supervisor verification and optional location
- Worker photo uploads, announcements, renewal reminders
- Super Admin website content editing
- Account deletion flow and optional worker sign-in by phone code

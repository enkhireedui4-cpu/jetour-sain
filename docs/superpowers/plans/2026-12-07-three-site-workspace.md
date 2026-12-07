# Three-site staff workspace

The approved first release stays in place while a dedicated staff sign-in protects the new workspace. A confirmed Supabase account and a verified TOTP challenge are required. Staff access is loaded from the database for every private request. The owner can give a staff member a different role on each site.

1. Verify scope and MFA with focused tests. Store revocable staff access separately from the existing Jetour login. Keep Supabase access tokens in short-lived encrypted HTTP-only cookies during enrollment.
2. Reuse Jetour content and requests. Add site adapters for Chery and Sain Motors. Use immutable public snapshots for content; builds consume only published content and expose their active version. Keep leads in their original systems and store only workflow metadata in the workspace database.
3. Build and verify the shared inbox, per-site editor, staff permissions, and least-privilege server routes. Audit material actions. Permanent removal of customer data is a separately authorized operation.
4. Verify isolated browser flows and each site's build before production setup. Production requires a confirmed owner email, Supabase invitation settings, lead relay credentials, deploy hooks, and DNS for admin.sainmotors.mn.

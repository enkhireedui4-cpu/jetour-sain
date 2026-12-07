# Jetour admin first release

Spec [Sain Motors admin workspace](../specs/2026-12-07-admin-workspace-design.md)

1. Add request archive metadata and audit events. Test that archiving filters a request without losing its status, restoring makes it visible, and repeated operations create no duplicate event. Keep existing request intake independent.
2. Add drafts and immutable publication history for models, news and offers. Test that public content is untouched before publish, concurrent editing is detected, and a previous snapshot restores the previous content. Use the existing publication tables and cache invalidation.
3. Add bounded JPEG, PNG and WebP uploads converted to WebP. Test rejection by decoded file type and size. Restrict draft image access to the admin session and publish referenced images atomically.
4. Wire the forms, responsive previews, draft queue, history and filtered request archive into the existing admin. Verify session checks, malformed and stale requests, public and draft routes, and the production build on a disposable database.

Production rollout applies additive SQL separately from the Next.js build. The request adapter contract for follow-on work keeps source site, source ID and timestamps distinct from the common status and assignment fields.

With the deployment's PostgreSQL credentials injected by the hosting environment, generate the client with `npm run db:generate:pg`, then run `node scripts/migrate-admin-workspace.mjs` before routing traffic to the release. This script can be rerun. The normal build never imports content or runs this migration.

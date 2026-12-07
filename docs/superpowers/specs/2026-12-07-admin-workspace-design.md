# Sain Motors admin workspace

Staff use one workspace for site content and sales requests. Roll out Jetour editing first, then connect the existing Chery and Sain Motors request stores, then add their content publishing.

The first release extends the Jetour admin and database. Content drafts have optimistic concurrency protection. Publishing writes a snapshot, promotes the draft and makes its image assets available in a single transaction. Rollback loads an earlier snapshot for review. Content readers keep using the current tables and cache invalidation. Image uploads are bounded and converted to WebP, with same-origin delivery compatible with public rendering. Sales requests can move to an archive and return with their original status. Changes are attributed to the signed-in account.

The central workspace uses the Sain Motors identity and Jetour's existing typography and red accent. A compact navigation rail keeps the desktop page focused on work. On mobile, navigation wraps above the content. The requests view exposes filters and archive controls alongside the queue. Image previews offer separate wide and phone crops.

Existing request intake and public site URLs must keep working. Each remote request adapter must preserve its source record and expose only required fields. Before opening staff access across sites, enable named accounts, enforce MFA, and scope all content and request operations at the server. Chery editing needs a validated content source. Sain Motors publishing needs a verified snapshot consumed by a static build.

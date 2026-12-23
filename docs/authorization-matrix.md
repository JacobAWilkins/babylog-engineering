# Authorization matrix

Local results from scripts/backend.mjs at 3600c17. Each policy row passed with a separate ordinary Auth session or the unauthenticated API key. Capabilities below apply to the seeded shared profile. An authenticated user can create their own new profile. Relationship labels such as Parent do not confer authority.

| Actor | Profile and activity read | Activity create, edit, delete | Profile edit | Profile delete | Membership visibility and control | Local policy test |
|---|---|---|---|---|---|---|
| Owner | Yes | Yes | Yes | Yes, current parent and children | All, manage | Pass |
| Admin | Yes | Yes | Yes | No | All, manage | Pass |
| Editor and second editor | Yes | Yes | No | No | Own active link | Both passed |
| Viewer | Yes | No | No | No | Own active link | Pass |
| Pending | No | No | No | No | Own verified email invitation, accept only | Pass |
| Unrelated | No | No | No | No | None | Pass |
| Revoked | No | No | No | No | None | Pass |
| Anonymous | No | No | No | No | None | Pass |

The table describes combined evidence from the matrix, deletion, invitation and revocation tests. Only the owner successfully deletes a profile in the suite. manage_caregiver implements invite, change, revoke and accept. An admin can delegate admin permission. Only a matching confirmed address can consume a pending invitation. Concurrent membership changes and record writes serialize on the same profile lock. A revoked author loses row visibility and receipt replay. A different queued editor receives a durable permission failure.

For each role the suite attempts direct insert, update and delete through PostgREST against babies, activities, caregivers and user_data. None may write directly. Ordinary reads of user_data return only the caller's legacy backup. Receipt tables are inaccessible through public and private schema requests. Invoker RPCs require an authenticated caller. Private functions derive auth.uid(), run with empty search paths and do their own permission checks. Table-owner lookups prevent recursive caregiver and profile RLS. The API exposes only public. The fixture verifier observes receipt metadata and cleanup counts out of band.

## Private bucket

| Role | Read, list and sign | Upload and overwrite | Remove |
|---|---|---|---|
| Owner | Profile | Own prefix | Any valid object for profile |
| Admin and editors | Profile | Own prefix | Own prefix |
| Viewer | Profile | Denied | Denied |
| Pending, revoked, unrelated, anonymous | Denied | Denied | Denied |

The real Storage case passed with a synthetic 1×1 PNG. It checks per-role folder listing, download, signing, unauthorized overwrite, scoped uploads, delete effects, another uploader's prefix and an extra directory. The owner removed an editor's object after revocation. A denied removal can look successful with an empty result, so the test reads the object again. Tests sample representative paths and requests. They do not enumerate every endpoint or path encoding.

baby-photos is private. Names must be uploader UUID / profile key / simple filename with png, jpg, jpeg or webp extension. Limit 5 MiB. A MIME allowlist cannot establish content safety. Clients save paths and previews. Rendering requests a 300-second signed URL and refreshes it in memory after four minutes. The test exercised a two-second expiry and separately showed that a previously issued link still worked immediately after revocation while new signing failed. RLS alone does not enforce a maximum requested signing lifetime. Prior downloads, previews, caches and browser data can survive revocation.

## Deferred cleanup contract

The profile transaction records private.cleanup even if no uploads are known. It removes the membership authority needed to access paths. A synthetic deletion left one inaccessible object, verified through a read-only aggregate. An interrupted scan rolled back. A new transaction found the same outstanding object. Duplicate deletion produced the original receipt and a single job. No physical deletion worker runs here.

A future restricted worker should claim a job with a lease, enumerate all uploader prefixes for the exact profile segment, paginate and remove via the Storage API, treat missing objects as complete, then rescan before completion. Persist failure schedules and retry after interrupted batches. Sweep late uploads and orphaned individual replacements periodically. Never delete storage.objects rows by hand. Keep profile keys reserved. Validate partial batches, concurrent uploads, failed removals and post-cleanup scans on disposable services before claiming erasure.

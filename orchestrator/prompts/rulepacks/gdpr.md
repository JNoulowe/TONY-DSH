# Rule pack: gdpr

GDPR as executable obligations, not policy prose. Loaded for projects with a GDPR compliance profile.

- Right to deletion is executable: after the delete flow, query the database and confirm the records are gone, including derived and cached copies.
- Deletion covers every surface: primary records, backups and retention copies, logs, caches, and third-party syncs.
- Consent before tracking: observe network traffic and confirm no tracking, analytics, or marketing calls fire before consent is given.
- Consent is granular, recorded with a timestamp and version, and revocable — revocation stops tracking at the same layer.
- Consent state is authoritative state: the recorded consent, not the UI, decides whether tracking fires.
- Data export: the user can retrieve their data in a portable, documented format; the export endpoint is tested like any critical flow.
- Data subject requests (access, deletion, export) have a measured SLA and are verified end-to-end.
- Retention limits are enforced by code, not policy: automated deletion at the documented horizon, with the schedule verified.
- Data residency is verified at the storage layer: confirm the actual region of every datastore that holds personal data.
- Audit trail: the required events are actually written — access, deletion, export, consent changes — and the trail is queryable for proof.
- PII minimization: collect only what the role requires; fields that are collected but unused are a finding.
- A requirement that cannot be tested is not yet specified: every GDPR obligation ships as an executable assertion.
- Vendor data processing: third-party processors are enumerated and their data flows are documented and tested.
- Regulatory interpretation is escalated, never assumed.
- Breach-readiness: the incident path knows what to notify and when; the notification step is drilled, not improvised.

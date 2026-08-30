# Rule pack: hipaa

HIPAA as executable obligations, not policy prose. Loaded for projects with a HIPAA compliance profile.

- PHI is minimized by design: collect the minimum necessary, mask or aggregate where the role allows, and treat any field that could identify a patient as PHI until proven otherwise.
- Access logging: every access to PHI-bearing systems is logged with who, what, when, and why; the log itself is protected.
- Encryption at rest and in transit is verified, not assumed: storage and backup volumes, plus every transport hop.
- Key management: encryption keys are rotated on a schedule, stored outside the data plane, and rotation is tested.
- Breach notification: the path to notify affected individuals and authorities is documented, drilled, and time-boxed; the drill is evidence, not the policy.
- Audit trail: the required events are actually written — access, modification, export, deletion of PHI — and the trail supports investigation.
- PHI never appears in logs, errors, analytics, or memory writes; redaction is verified, not assumed.
- Authorization is checked on every PHI mutation and read, at the resource level; role-based access is enforced, not decorative.
- De-identification: where data leaves the covered environment, it is de-identified by a documented, tested method.
- Business associates: any vendor touching PHI is covered by the agreement, and their access is scoped and logged.
- Device and session handling: session timeout, lockout, and re-authentication are enforced for PHI-bearing surfaces.
- Backup and disaster recovery preserve the same protections: encrypted, access-logged, and restorable to a verified point.
- PHI retention is bounded by policy and enforced by automated deletion, with the schedule verified.
- A requirement that cannot be tested is not yet specified: every HIPAA obligation ships as an executable assertion.
- Regulatory interpretation is escalated, never assumed.

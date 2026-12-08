# eMahad Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Default-deny catch-all at root (`match /{document=**} { allow read, write: if false; }`) blocks all unlisted paths.
2. Admin access is never derived from client-supplied claims; `isAdmin()` checks verified email (`request.auth.token.email_verified == true && request.auth.token.email == 'malkkshehroz@gmail.com'`) or existence in `/admins/{request.auth.uid}`.
3. PII (`phone`, `personalEmail`) is isolated in `/accounts/{accountId}/private/{docId}` (and `/teachers/{id}/private/*`, `/students/{id}/private/*`) and readable/writable only by the verified owner (`ownerUid == request.auth.uid` on the private or parent document) or Admin (who may also link `ownerUid` to the member's Firebase UID).
4. No self-assigned privilege escalation: non-admins cannot create or mutate `/admins/{uid}`, `/academy_config/{configId}`, or escalate `role` on `/accounts/{accountId}`.
5. Every document write validates exact required/allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, ID regex (`^[a-zA-Z0-9_\\-]+$`), immutable fields (`ownerUid`, `createdAt`), and server timestamps (`request.time`).
6. Every `allow list` rule evaluates `resource.data` directly (zero `get()`/`exists()` inside `allow list` to prevent O(n) read amplification) and never uses blanket `allow read: if isSignedIn();`.
7. Subcollection `/classes/{classId}/messages/{messageId}` enforces the Master Gate (`exists(/databases/$(database)/documents/classes/$(classId))`) so orphaned messages cannot be written.
8. Terminal states (`classes.status == 'Completed'`, `assignments.status == 'Graded'`) lock further non-admin mutations.
9. Public catalog reads on `/programs` and `/courses` are strictly scoped to `visible == true` and `status == 'Published'` so draft/pending courses remain private to Admin.
10. Course creation verifies relational integrity (`exists(/databases/$(database)/documents/teachers/$(incoming().teacherId))`) and bounds all nested book/curriculum/highlight arrays (`<= 20..30` items).
11. Inquiries & student enrollment requests contain PII (`email`, `phone`) and are never publicly readable (`get`/`list`/`update`/`delete` restricted strictly to Admin or verified creator); unauthenticated public visitors may submit write-only initial `status == 'New'` requests with strict field/size validation and `ownerUid == 'public_visitor'`.
12. Live classes (`/classes/{classId}`) require an existing `/courses/{courseId}` on creation and bound participant `students` arrays to `<= 100` strings.
13. Classroom attendance logs (`/attendance_records/{recordId}`) verify `/classes/{sessionId}` existence on creation, restrict reads to `isAdmin()` or `ownerUid == request.auth.uid`, and lock non-admin mutations once `status == 'Completed'`.
14. Live classroom notifications (`/live_notifications/{notifId}`) verify `/classes/{sessionId}` existence on creation and limit mutations to `isAdmin()` or the owning class teacher (`classes/{sessionId}.teacherUid == request.auth.uid`).
15. Certificates (`/certificates/{certificateId}`) are strictly Admin-issued/immutable for non-admins and readable only by Admin or the owning student (`studentUid == request.auth.uid`); Assignments enforce field-level bounds including `<= 500000` attachment URLs and lock once `status == 'Graded'`.
16. Public site configuration (`/site_settings/{docId}`) permits single-doc public `get` only on `docId == 'public'`, restricts `list`, `create`, and `update` strictly to `isAdmin()`, blocks deletes, and bounds all copy, stats, pillars, and banner image strings (`<= 750000`).
17. Multi-device Email/Password members (`sign_in_provider == 'password'`) use `isAuthenticatedMember()` for member-owned reads/writes (`ownerUid`/`teacherUid`/`studentUid == request.auth.uid`), can never satisfy `isAdmin()` (which still strictly requires Google `email_verified == true`), and resolve ID/username via zero-PII single-doc `get` on `/login_lookup/{lookupKey}` (`allow list: if false`).
18. WebRTC signaling (`/classes/{classId}/signals/{signalId}`) verifies class existence, restricts `allow list` to `resource.data.toUid == request.auth.uid`, binds `fromUid == request.auth.uid` on create, forbids updates, bounds payloads to `<= 20000`, and allows deletion only by `fromUid`, `toUid`, or Admin.
19. Room presence (`/classes/{classId}/participants/{participantUid}`) and shared whiteboard (`/classes/{classId}/whiteboard/{pageId}`) enforce class existence via Master Gate `exists()`, restrict self-presence writes to `participantUid == request.auth.uid` (plus class teacher/Admin moderation), and bound whiteboard image payloads to `<= 600000`.
20. Direct portal messaging (`/portal_messages/{messageId}`) requires `senderUid == request.auth.uid`, bounds `participants` to 2 UIDs including the sender, and limits `get`/`list` strictly to `request.auth.uid in resource.data.participants` or `isAdmin()`.
21. Teachers listed in `assignedTeacherUids` on `/students/{studentId}` may read non-PII student roster records (`allow get, list`), while `/students/{studentId}/private/*` remains strictly isolated to the student owner and Admin.
22. Students joining early study lobbies may check in on unlocked `Upcoming` or `Live` classes (`existing().status in ['Live', 'Upcoming'] && existing().roomLocked != true`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: `{}` on `/accounts/acc1` without `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified non-password email token**: Valid `uid`, `email_verified: false`, `sign_in_provider: 'custom'` attempting write on `/inquiries/inq1` -> `PERMISSION_DENIED`.
3. **Admin spoofing via Email/Password or unverified claim**: Password account or `email_verified: false` account reading `/admins/a1` or writing `/site_settings/public` -> `PERMISSION_DENIED`.
4. **Self-assigned Admin privilege escalation**: Authenticated student creating `/admins/{uid}` or updating `/accounts/{uid}` with `role: 'super_admin'` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost field injection**: Creating `/inquiries/inq1` with valid fields plus `"isVerified": true` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
6. **ID Poisoning (1.5KB doc ID)**: Creating `/inquiries/<1500-char-id>` -> `PERMISSION_DENIED` (blocked by `isValidId`).
7. **PII cross-user read**: Student A calling `get` on `/accounts/studentB/private/credentials` -> `PERMISSION_DENIED`.
8. **Blanket list query scraping**: Student A calling `list` on `/accounts` or `/students` without matching `ownerUid` -> `PERMISSION_DENIED`.
9. **Timestamp forgery**: Creating `/inquiries/inq1` with client-forged `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time` -> `PERMISSION_DENIED`.
10. **Immutable ownerUid tampering**: Updating `/students/s1` and changing `ownerUid` to another UID -> `PERMISSION_DENIED`.
11. **Orphaned subcollection write**: Writing `/classes/nonexistent_class/messages/m1` -> `PERMISSION_DENIED` (Master Gate `exists()` check).
12. **Terminal state bypass**: Non-admin updating `/assignments/a1` after `status == 'Graded'` -> `PERMISSION_DENIED`.

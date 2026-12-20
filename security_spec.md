# HUB Security Specification (Payload-First TDD)

## 1. Data Invariants
- No raw image/video blobs are ever stored inside Firestore documents.
- Personally Identifiable Information (`email`) lives strictly inside `/users/{userId}/private/settings` and is never exposed in `/users/{userId}` or Hub member lists.
- College Hub posts (`/colleges/{collegeId}/posts/{postId}`) and member directories (`/colleges/{collegeId}/members/{userId}`) require verified membership (`status == 'verified'`) on the parent college's membership subcollection.
- Self-verification privilege escalation is blocked on membership creation unless using a server/admin-approved flow or `pending` status request.
- Conversations and messages are restricted strictly to `senderId` or `recipientId` participants.
- Reports are write-once by authenticated users (`status == 'open'`) and readable only by the reporter or an admin.
- Notifications are strictly private to `recipientId`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Identity Spoofing on Post Create**: `authorId: "other-user"` != `request.auth.uid` -> DENIED.
2. **Shadow Field Injection on User Profile**: `{ username: "alex", isAdmin: true }` -> DENIED (`hasOnly`).
3. **Oversized ID Poisoning**: document ID of 500 characters or invalid chars -> DENIED (`isValidId`).
4. **PII Cross-User Read**: non-owner reading `/users/alice/private/settings` -> DENIED.
5. **Unverified Hub Post Read**: user without verified membership reading `/colleges/northbridge/posts/p1` -> DENIED.
6. **Self-Assigned Verified Role**: non-admin writing `status: "verified"` directly via client when requesting admin approval -> DENIED.
7. **Unauthorized Conversation Snooping**: third party reading `/conversations/c1/messages/m1` -> DENIED.
8. **Notification Scraping**: user listing `/notifications` without `recipientId == request.auth.uid` -> DENIED.
9. **Immutable Author Tampering**: updating `authorId` on an existing post -> DENIED.
10. **Oversized Caption Bomb**: `caption` exceeding 1,200 chars -> DENIED.
11. **Fake Report Resolution**: reporter setting `status: "reviewed"` on create -> DENIED.
12. **Blanket Unauthenticated Write**: unauthenticated create on `/posts/p1` -> DENIED.

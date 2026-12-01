# Security Specification — PigaPlay Tanzania Firestore Rules

## 1. Data Invariants
1. **Owner Isolation**: Every user profile (`/users/{userId}`), bet ticket (`/users/{userId}/bets/{betId}`), and wallet transaction (`/users/{userId}/transactions/{txId}`) is strictly owned by `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Master Gate**: Subcollections `/bets` and `/transactions` verify parent `/users/{userId}` document existence via `exists(...)`.
3. **Immutable Audit Trail**: `WalletTransaction` records cannot be updated or deleted once created.
4. **Terminal State Locking**: A `BetTicket` with `status != 'open'` cannot be modified or deleted. An `'open'` ticket can only transition to `'cashed_out'` with `cashoutOffer == 0`.
5. **Booking Code Integrity**: `/sharedSlips/{betCode}` supports single-document lookup (`get`) by signed-in verified users, blocks collection `list` scraping, and cannot be overwritten or deleted once published.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Verified user `userB` attempting `get` on `/users/userA` (PII isolation).
3. Verified user `userA` attempting `list` on `/users` (blanket user scraping).
4. Creating `/users/userA` with `uid: "userB"` (identity spoofing).
5. Creating `/users/userA` with an extra shadow field `isAdmin: true` (shadow field injection).
6. Creating `/users/userA` with client-forged `createdAt` instead of `request.time`.
7. Updating `/users/userA` attempting to mutate immutable `uid` or `createdAt`.
8. Updating `/users/userA` with negative `balance: -500`.
9. Creating `/users/userA/bets/bet1` with a 150-char document ID or invalid characters (`bet$1`).
10. Creating `/users/userA/bets/bet1` with `selections: []` (empty list) or non-map elements.
11. Updating a settled bet (`status: "won"`) back to `status: "open"` (terminal state bypass).
12. Listing `/sharedSlips` as `userA` to scrape all shared booking codes.

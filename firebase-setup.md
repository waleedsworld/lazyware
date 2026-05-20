# Lazyware Managed DB Path

Use Firebase for the quick managed setup:

1. Enable Firebase Authentication with email/password.
2. Create a Firestore database.
3. Add the rules from `firestore.rules`.
4. Store public profile data in `profiles/{uid}`.

Profile document shape:

```json
{
  "username": "signal_acolyte",
  "email": "user@example.com",
  "approvalStatus": "pending",
  "signalScore": 42,
  "createdAt": "serverTimestamp"
}
```

Passwords never go into Firestore. Firebase Auth owns email/password login. The page only needs `username`, `email`, `approvalStatus`, and `signalScore`.

Public leaderboard query:

```js
query(
  collection(db, "profiles"),
  where("approvalStatus", "==", "approved"),
  orderBy("signalScore", "desc"),
  limit(50)
)
```

Approval flow:

- New signup creates Firebase Auth user.
- Create `profiles/{uid}` with `approvalStatus: "pending"`.
- Moderation/admin page updates `approvalStatus` to `"approved"`.
- Public leaderboard only reads approved profiles.

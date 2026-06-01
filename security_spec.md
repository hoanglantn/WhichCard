# Security Specification: "Which Card" Applet

This document describes the security invariants, threat modeling, and test assertions designed to enforce a zero-trust, mathematically hard perimeter around the Firebase Firestore backend of the "Which Card" application.

## 1. Zero-Trust Data Invariants

1. **Strict User Isolation**: All personal resources (`categories`, `cards`, `transactions`) MUST be stored under private user paths `/users/{userId}/...` where `userId` matches the caller's secure authenticated UID (`request.auth.uid`). No user can read, list, create, update, or delete another user's personal documents under any condition.
2. **Deterministic Schemas**: Document keys and data types must strictly correspond to the system's TypeScript types. Overwriting schema structures with extraneous fields ("Shadow Fields") or malformed types must be blocked by the rule engine.
3. **Identifier Sanity**: All document identifiers must meet static size bounds and match standard identifier patterns `^[a-zA-Z0-9_\-]+$` to prevent denial-of-wallet path injection.
4. **Authorized Session Only**: Unauthenticated operations on the database are strictly denied. Every read and write requires a valid, verified Firebase Auth token.

---

## 2. The "Dirty Dozen" Payloads

These 12 malicious or malformed payloads constitute the security suite used to verify that the generated firestore rules are robust and leak-proof.

### 1. Spoof Owner Path (Path hijacking)
An attacker (called Bob) attempts to read or write directly to Alice's path.
```json
// Path: /users/alice_user_123/categories/c_mal_1
// Auth UID: "bob_user_456"
{
  "id": "c_mal_1",
  "name": "Hacked Category"
}
```
*Expected Result: PERMISSION_DENIED*

### 2. Shadow Fields Injection (Shadow Update)
An attacker attempts to inject unsupported keys (representing privileges or meta) into a Category document to bypass future filtering.
```json
// Path: /users/bob_user_456/categories/c1
// Auth UID: "bob_user_456"
{
  "id": "c1",
  "name": "Groceries",
  "isSystemAdmin": true,
  "bypassLimit": "yes_please"
}
```
*Expected Result: PERMISSION_DENIED (Strict key validation failure)*

### 3. ID Poisoning (Resource Exhaustion)
An attacker attempts to create a category with a huge, memory-exhausting, or escape-sequence containing ID.
```json
// Path: /users/bob_user_456/categories/c1_vveeeeeeeeeeeeerrrrrrrrrryyyyyyyy_loooooooooooonnnnnnnnnngggggggg_iddddddddddd_超过128字节xxxxx_blah_blah_blah
// Auth UID: "bob_user_456"
{
  "id": "c1_vveeeeeeeeeeeeerrrrrrrrrryyyyyyyy_loooooooooooonnnnnnnnnngggggggg_iddddddddddd_超过128字节xxxxx_blah_blah_blah",
  "name": "Toys"
}
```
*Expected Result: PERMISSION_DENIED (isValidId size/pattern failure)*

### 4. Malformed Type representation (Boolean Spoof)
An attacker defines the `name` field as a boolean variable instead of a string to break listing/sorting components.
```json
// Path: /users/bob_user_456/categories/c2
// Auth UID: "bob_user_456"
{
  "id": "c2",
  "name": true
}
```
*Expected Result: PERMISSION_DENIED (Type Check failure)*

### 5. Out-of-Bounds Category Strings (Gigantic Fields)
An attacker passes an absurdly large string space to the database to maximize database size bills.
```json
// Path: /users/bob_user_456/categories/c3
// Auth UID: "bob_user_456"
{
  "id": "c3",
  "name": "[A string of 1,001 spaces or highly nested content to flood memory buffers]"
}
```
*Expected Result: PERMISSION_DENIED (String boundaries violation)*

### 6. Incomplete Schema Write (Missing Fields)
An attacker attempts to create a Card configuration but fails to provide the required `categoryRates` mapping, which would cause runtime layout crashes for downstream users.
```json
// Path: /users/bob_user_456/cards/test_card
// Auth UID: "bob_user_456"
{
  "id": "test_card",
  "name": "Half Baked Card"
  // missing categoryRates and tiers
}
```
*Expected Result: PERMISSION_DENIED (Incomplete keys)*

### 7. Bad Value Types inside Nested Object (Reward config poisoning)
An attacker attempts to configure card rewards where the rate is a string `"8.5%"` instead of a number `0.085`.
```json
// Path: /users/bob_user_456/cards/test_card2
// Auth UID: "bob_user_456"
{
  "id": "test_card2",
  "name": "Premium Rewards Card",
  "categoryRates": {
    "c1": {
      "rate": "five percent",
      "cap": null
    }
  },
  "tiers": []
}
```
*Expected Result: PERMISSION_DENIED (Property shape validation failure)*

### 8. Malformed Floating Precision (Negative Transaction Amount)
An attacker issues a transaction logging negative values (e.g., returning arbitrary balances).
```json
// Path: /users/bob_user_456/transactions/t_mal
// Auth UID: "bob_user_456"
{
  "id": "t_mal",
  "date": "2026-06-01T09:00:00Z",
  "categoryId": "c1",
  "amount": -5000.50,
  "details": "Refund Hack",
  "cardId": "maybank"
}
```
*Expected Result: PERMISSION_DENIED (Boundary constraint: amount must be positive)*

### 9. Illegal Self-Claim (Self-Assigned User Roles)
An attacker registers user profile claiming global admin status.
```json
// Path: /users/bob_user_456
// Auth UID: "bob_user_456"
{
  "uid": "bob_user_456",
  "email": "attacker@gmail.com",
  "role": "admin",
  "isAdmin": true
}
```
*Expected Result: PERMISSION_DENIED (Admin or status spoof blocker)*

### 10. Temporal Counterfeits (Timestamp spoofing)
An attacker saves a transaction with invalid date patterns.
```json
// Path: /users/bob_user_456/transactions/t_time_hack
// Auth UID: "bob_user_456"
{
  "id": "t_time_hack",
  "date": "not_a_valid_date",
  "categoryId": "c1",
  "amount": 10.50,
  "details": "Testing time validation",
  "cardId": "maybank"
}
```
*Expected Result: PERMISSION_DENIED (Property pattern validation failure)*

### 11. Transaction Category Orphans (Referential Failure)
An attacker attempts to write a transaction referring to a category ID that does not exist in their setup.
```json
// Path: /users/bob_user_456/transactions/t_orphan
// Auth UID: "bob_user_456"
{
  "id": "t_orphan",
  "date": "2026-06-01T09:12:00Z",
  "categoryId": "c_missing_ref_999",
  "amount": 25.0,
  "details": "Orphan Txn",
  "cardId": "maybank"
}
```
*Expected Result: PERMISSION_DENIED (Referential verification check fails)*

### 12. Blanket Information Sweeping (Secure List query violation)
An attacker attempts to scrape across the user table by performing wide-scale lists without strict user scope filters.
```json
// Query: List categories under /users/alice_user_123/categories/
// Auth UID: "bob_user_456" (signed in, but bob cannot access alice's table)
```
*Expected Result: PERMISSION_DENIED (Secure collection list query check)*

---

## 3. Test Runner Definition

To automate rule security checks locally, we outline a TypeScript assertion runner using the Firebase Rules Unit Testing Library (`@firebase/rules-unit-testing`).

```typescript
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import * as fs from 'fs';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'striped-decoder-s4jp1',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
      host: 'localhost',
      port: 8080
    }
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('Firebase Security Rules Affirmation', () => {
  test('Bob cannot write to Alice categories', async () => {
    const bobDb = testEnv.authenticatedContext('bob_user_456').firestore();
    const aliceDocRef = doc(bobDb, 'users/alice_user_123/categories/c_mal_1');
    await assertFails(setDoc(aliceDocRef, { id: 'c_mal_1', name: 'Premium Hacked' }));
  });

  test('Bob cannot write category with shadow field isSystemAdmin', async () => {
    const bobDb = testEnv.authenticatedContext('bob_user_456').firestore();
    const myDocRef = doc(bobDb, 'users/bob_user_456/categories/c1');
    await assertFails(setDoc(myDocRef, { id: 'c1', name: 'Groceries', isSystemAdmin: true }));
  });

  test('Bob can write a valid category inside his own folder', async () => {
    const bobDb = testEnv.authenticatedContext('bob_user_456').firestore();
    const myDocRef = doc(bobDb, 'users/bob_user_456/categories/c1');
    await assertSucceeds(setDoc(myDocRef, { id: 'c1', name: 'Groceries' }));
  });
});
```

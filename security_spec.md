# Security Specification — KaryaPay HRM Firestore Rules

## 1. Data Invariants
1. **Admin Authority**: Only verified admins (`request.auth.token.email == 'hegarwahyu2@gmail.com' && request.auth.token.email_verified == true` or `/admins/{uid}`) may create/edit/delete positions, employees, work schedules, payroll runs, or approve/reject leave requests.
2. **Employee Ownership & Active Status**: An employee can only create an attendance record for their own `request.auth.uid`, with deterministic ID `{uid}_{YYYY-MM-DD}`, only if `/employees/{uid}` exists and has `status == 'aktif'`.
3. **Immutable Daily Rate Snapshot**: When an employee clocks in, `dailyRateSnapshot` MUST equal `get(/databases/$(database)/documents/employees/$(request.auth.uid)).data.dailyRate`. Employees cannot forge a higher daily rate.
4. **Mandatory Selfie Size Guard**: `clockInSelfie` on create and `clockOutSelfie` on clock-out update must be non-empty strings (`>= 100` chars) and strictly capped (`<= 150000` chars) to prevent empty bypasses or 1MB doc exhaustion.
5. **Terminal Clock-Out Lock**: Once `clockOutAt` is populated on an attendance record, employees cannot overwrite or tamper with their historical attendance record; only admins can make corrections.
6. **Leave Approval Integrity**: Employees can only submit leave requests with `status == 'menunggu'`, empty `reviewNote`, and empty `reviewedBy`. Once `status` becomes `'disetujui'` or `'ditolak'`, employees cannot mutate the record.
7. **PII Isolation & Query Enforcement**: Employees can only `get` or `list` their own `/employees/{uid}`, `/attendance`, and `/leaveRequests` documents where `employeeUid == request.auth.uid`. Blanket reads across employee records are forbidden.
8. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps must match `request.time`, and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous client attempts `getDocs(collection(db, 'employees'))`.
2. **Admin Email Spoof (`email_verified: false`)**: Attacker signs in with unverified `hegarwahyu2@gmail.com` token and reads `/payrollRuns`.
3. **Employee Self-Promotion**: Employee updates `/employees/{uid}` adding `{ dailyRate: 9999999 }` or writes `/admins/{uid}`.
4. **Shadow Field Injection**: Employee clocks in with extra ghost field `{ isAdminOverride: true }`.
5. **Cross-Employee Clock-In Spoofing**: Employee A creates `/attendance/{empB}_{date}` with `employeeUid: empB`.
6. **Daily Rate Tampering on Clock-In**: Employee clocks in with `dailyRateSnapshot: 5000000` when their `/employees/{uid}.dailyRate` is `250000`.
7. **Blank Selfie Bypass**: Employee clocks in with `clockInSelfie: ""`.
8. **1MB Payload Exhaustion**: Employee submits a 500KB string in `clockInSelfie` or a 2KB string as document ID.
9. **Post-ClockOut History Rewrite**: Employee attempts to update `clockInAt` or `status` after `clockOutAt` is already set.
10. **Self-Approving Leave Request**: Employee creates a `/leaveRequests/{id}` with `status: 'disetujui'` or updates an existing leave request's `status` to `'disetujui'`.
11. **Cross-Employee PII Scraping**: Employee A executes `getDocs(collection(db, 'attendance'))` without `where('employeeUid', '==', uidA)`.
12. **Client Timestamp Forgery**: Employee submits `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()`.

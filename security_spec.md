# Security Specification - Volver a Mí

## Data Invariants
1. A user can only read and write their own profile (except for limited fields).
2. Only admins (coaches) can create/update events and daily messages.
3. Users can only see events targeted at 'all', their specific group, or themselves.
4. Users can read daily messages.
5. Objectives are linked to a specific user; only that user and the coach can read/write them.

## The "Dirty Dozen" Payloads
1. **Malicious Profile Update**: User A tries to change User B's name.
2. **Privilege Escalation**: User A tries to set `role: 'admin'` on their own profile.
3. **Ghost Objective**: User A tries to create an objective for User B.
4. **Illegal Event Creation**: Non-admin tries to create an event.
5. **Event Hijacking**: Non-admin tries to update an existing event.
6. **Group Event Leak**: User not in "Paz mental" tries to read an event for "Paz mental".
7. **Private Event Leak**: User A tries to read an event targeted at User B.
8. **Malicious Message**: Non-admin tries to post a daily message.
9. **Large Payload**: User tries to save a 1MB string in an objective title.
10. **ID Poisoning**: Creating an objective with an extremely long ID.
11. **Timestamp Spoofing**: User tries to set a past `date` for a new objective (client-side bypass).
12. **Orphaned Record**: Creating an objective for a non-existent user.

## Test Runner (Logic Overview)
We will verify that `PERMISSION_DENIED` is returned for all cross-user or unauthorized admin-level operations.

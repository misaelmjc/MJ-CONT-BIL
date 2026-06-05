# Security Specification

## Data Invariants
- A company must have an owner taking the form of a User ID.
- Access to child collections (employees, journal entries, chat messages) requires read/write access to the parent company.

## Dirty Dozen Payloads
1. Create company with shadow field `isAdmin: true`.
2. Update company `ownerId` to someone else's ID.
3. Access company without auth.
4. Read PII (employees) of a company not owned.
5. Create an employee with negative salary.
6. Create an employee string ID exceeding 128 characters.
7. Send chat message as another user.
8. Modify `createdAt` timestamp of a message during update.
9. Delete a journal entry without being owner.
10. Blanket query on all companies.
11. Update company with invalid status string enum.
12. Create a journal entry where `companyId` doesn't match the path.

## Test Runner
(Will be implemented in `firestore.rules.test.ts`)

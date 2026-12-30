# WorkSphere — Blueprint

Status: rewritten from the 28 December 2026 handover. Replaces it as the working reference.
Location once committed: `docs/BLUEPRINT.md` in the repository.

## 1. Purpose

WorkSphere is an HR and workplace administration system. It has two uses:

1. **A product.** One codebase, configured for each organisation, so it can run as a real HR system for that organisation.
2. **A learning and portfolio project.** Each feature is built to a stated HR process, tested, and recorded.

The first deployment is the demonstration organisation **NEXORA BUSINESS SOLUTIONS** (fictional, 100 synthetic employees). Every later organisation is a copy of the same repository with its own configuration.

## 2. How we work

- **The repository is the single source of truth.** Code, database changes, seed data and this blueprint live in git.
- **Every change is a commit.** The developer (the assistant) makes changes in the repository and explains each one. The owner pulls and runs the app; no manual file copying.
- **One feature at a time.** A feature is "done" only when it passes its written tests.
- **No claims without tests.** A page or dashboard card is not a workflow.
- **Plain language.** Technical decisions are explained before they are made.

### Setup without running commands on the owner's machine

- Use **GitHub Codespaces** (VS Code in the browser). Open the repository from GitHub and start the app from there. Nothing is installed locally.
- Or use **Vercel** connected to the repository: each commit to `main` deploys automatically.
- A local Windows setup is optional, not required.

## 3. Current repository state (audit, 28 December 2026)

Checked directly against `github.com/Sidolly20/Worksphere`, branch `main`, commit `79b8b97`.

| Area | Found in repository | Status |
|---|---|---|
| Next.js 16.4.5 + React + TypeScript + Tailwind | Yes | Default starter only |
| Supabase client, login, auth proxy | No | Not in repository |
| Employee Records page, dashboard | No | Not in repository |
| Database migrations, RLS policies | No | Not in repository |
| Four roles, profiles table | No | Not in repository |
| 100 synthetic employees | No | Not seeded |

**Conclusion:** the working features listed in the handover exist only on the owner's local computer and are not committed. Those features are unverified until they are committed and tested.

**First action:** commit the existing local work to `main` (or a branch), so the repository holds the real code. Until this happens, no feature is considered built.

## 3a. Progress (module 0)

- Database rules written: `supabase/migrations/0001_worksphere_core.sql` (tables `employee_records` and `profiles`, row-level access for all four roles).
- Access tests written: `supabase/tests/rls_tests.sql`, 16 checks covering anonymous users, HR, administrator, manager (own team only), employee (own record only), direct-ID attempts and refused writes. All pass on PostgreSQL 16.
- Automatic runs: `.github/workflows/db-access-tests.yml` runs the tests on every push to `main` and every pull request.
- Administrator rule decided: option 2. Administrators manage accounts and roles, and see no employee records. Enforced by `0003_option2_audit_and_hr_documents.sql`.
- Role changes are logged in `audit_events` (nobody can edit or delete entries). Only an HR officer can grant the HR or administrator role.
- HR documents: company policies are visible to all signed-in users; employee documents are visible only to HR and to the employee when HR marks them visible. Managers and administrators see no employee documents.
- Test suites: `rls_tests.sql` (16 checks), `03_option2_and_documents_tests.sql` (audit, roles, documents), `02_staff_number_tests.sql` (6 checks). All pass on PostgreSQL 16.
- Still to do: run the tests against a real Supabase test project; build the administrator accounts screen, the invitation flow, and the HR documents screen; then test each role through the login screens.

## 4. Roles and access

Four roles, enforced on the server and in the database, never only by hiding menu links.

| Role | Can see | Can change | Cannot see |
|---|---|---|---|
| Administrator | Accounts, roles, configuration, audit log, system health | Accounts, roles, configuration | Confidential HR case content and sensitive pay fields (unless HR grants a specific permission) |
| HR Officer | All employee records in the organisation, HR documents, leave, recruitment, reports | HR records, leave decisions, onboarding, reports | Private learning data of anyone |
| Manager | Direct reports and their team's leave, appraisals, development plans | Approvals for their team, appraisal input, development support | Other departments, pay fields, confidential HR cases |
| Employee | Own profile, own leave, own documents, own learning and development plan | Own contact details and learning progress; requests for other changes | Anyone else's record |

**Decision still open:** whether the administrator should see full employee records (Blueprint v1.0 says technical administration does not grant access to HR content). Until decided, the default is that administrators see account and role data only.

### Access tests (required before any module is "done")

For each role, test:

1. Allowed action succeeds.
2. Forbidden action is refused on the server, not only hidden.
3. A direct URL to another person's record is refused (for example, changing an ID in the address bar).
4. The same refusal happens when calling the API directly.
5. A logged-out user is sent to login.
6. A role change takes effect on the next request.

## 5. Shared data model

Every module reads from the same tables. Nothing is duplicated.

- **organisations:** one row per organisation (name, country, currency, pay-period rules).
- **employees:** the canonical record. Unique `employee_code` (for example `NX001`), name, department, position, manager, start date, employment type, status (`active`, `probation`, `on_leave`, `left`), and a link to the login account.
- **profiles:** the login account and role. One employee has at most one profile. One profile belongs to one organisation.
- **org_units:** departments and teams, with a parent for reporting lines.
- **positions:** job titles, grade and the skills each position requires.
- **pay_settings:** rates and rules (for example, pension percentage). Changed in one place, never typed into records. Each value has a source note and an effective date.
- **audit_events:** one table for every change: who, what, when, old value, new value.
- **workflow_items:** shared approval record used by leave, onboarding, documents and requests (state, owner, decision, date).

Rules:

- `employee_code` is the join key for every module.
- Monthly records (pay, attendance) join on employee code **and** month, so history is never overwritten.
- Leavers stay in the database, but are excluded from current-month lists by status.

## 6. Organisation configuration (for reuse)

To run WorkSphere for another organisation, one file changes; the code does not.

`config/organisation.ts` (created in the repository):
- organisation name, country and currency
- department names and codes
- position list and grades
- leave types and entitlements
- pay settings and their source notes
- role names as the organisation uses them

Each organisation gets its own deployment (its own Supabase project and Vercel project) from the same repository. This avoids sharing one database between organisations, which is safer for employee data. Multi-tenant (one database, many organisations) is possible later, but only with row-level security on `organisation_id` and a separate review.

Demo data for each organisation is generated from its configuration, so the demonstration always matches the real setup.

## 7. Modules and build order

Each module is built end to end: data, server rules, screen, tests, audit events.

| Order | Module | Depends on | Done when |
|---|---|---|---|
| 0 | Foundation: repository, login, roles, access tests | — | Four access tests pass for every role |
| 1 | Employee records: create, view, search, update, audit | 0 | HR can add an employee; manager and employee are refused other records |
| 2 | Synthetic data for NEXORA | 1 | 100 records seeded, repeatable, with probation, expiring contracts, incomplete documents, pending reviews |
| 3 | Org structure: departments, positions, reporting lines | 1 | Manager's team list matches the reporting line |
| 4 | Leave: request, approval, balances | 3 | Approval changes balance; manager sees only their team |
| 5 | Documents and HR cases | 1 | Confidential cases visible to HR only |
| 6 | Performance and development plans | 3 | Manager sees team; employee sees own plan |
| 7 | Learning and development (see section 8) | 6 | Enrolment and completion recorded against the employee |
| 8 | Recruitment and onboarding | 1, 3 | Candidate moves through states; new hire becomes an employee record |
| 9 | Payroll preparation | 1, pay_settings | Calculation matches a hand-checked sample |
| 10 | Reports and HR analytics | all above | Each measure states its definition and data quality |
| 11 | AI assistance | policy sources | Explains approved policy only; never decides outcomes |

**Analytics note:** analytics is a stated priority. Measure definitions (headcount, turnover, absence, training completion) are written in step 0. Dashboards are built once the data exists.

## 8. Learning, development and growth

Two separate environments, never mixed:

- **WorkSphere Learning Centre (organisation):** courses, enrolments, completion, skills, development plans for NEXORA employees. Linked to `employees`.
- **Private HR Development Laboratory (owner):** personal study notes, case exercises, assessments. **No foreign keys to employee tables and no access from any organisation role.** Enforced by a separate schema or project.

Growth features (organisation side):
- skills per position, with required level 1–4
- current level from self-assessment and manager's appraisal
- gap = required minus current; only gaps lead to suggestions
- suggestions come only from the course catalogue; each course has a link, provider and cost checked by a person
- development plan: employee chooses, manager approves, HR tracks completion

No course is presented as recognised by a professional body unless that recognition has been confirmed.

## 9. Responsible AI

AI may explain approved policies, summarise authorised information, draft documents, suggest learning resources and support analysis, with uncertainty stated.

AI must not decide hiring, promotion, discipline, dismissal, grievances, compensation or any other consequential employment outcome. Sensitive matters are escalated to an authorised person.

## 10. Data protection and safety

- Synthetic data only in development, learning exercises and public demonstrations.
- Seed scripts refuse identifiers that look real (for example, real bank or identity number formats).
- Real data is used only after a documented purpose, a retention period and a privacy review under the Nigeria Data Protection Act 2023.
- Secrets (Supabase service key, any API keys) stay on the server. `.env` files are excluded from git. Any key found in git history is rotated.
- Development, demo and production use separate Supabase projects.

## 11. Testing

- Each module has written tests before it is marked done.
- Automated checks, once set up:
  - Playwright for browser flows (login, role access, direct URLs)
  - Vitest for server rules (permissions, calculations, state changes)
- Each test records: date, role tested, expected result, actual result.
- A failed test blocks the next module.

## 12. Session rules for the developer (assistant)

- Read this blueprint and the repository before any change.
- State the goal, the files to change and the test that proves it works.
- Make one change at a time, commit it with a clear message, and explain it.
- Do not restart the architecture or replace approved foundations without a written reason.
- Record each session in `docs/LOG.md`: what changed, what broke, what was learned.

## 13. Open decisions

1. Administrator access to employee records (section 4).
2. Whether the owner wants a single deployment per organisation (recommended) or shared multi-tenant later.
3. Which code is the real current version: the owner's local folder (to be committed) or the GitHub `main` branch (scaffold only).
4. Hosting: Vercel plus Supabase (recommended for this stage) or another provider.

## 14. Next step

1. Commit the owner's local working code to the repository, so the code is in git.
2. Read `AGENTS.md` and the Next.js 16 guide in `node_modules/next/dist/docs/` before writing any code, as the repository instructs.
3. Run the foundation access tests (module 0) and report the results.

## 15. Build status (final, before first live test)

Built in the project:

| Area | What exists | Tested by |
|---|---|---|
| Access rules by role | Database rules for HR, administrator, manager, employee, anonymous | `rls_tests.sql` (16 checks) |
| Administrator accounts | Accounts screen, invitation (no password set by admin), role change, audit log | `03_option2_and_documents_tests.sql` (20 checks, shared with documents) |
| Elevated roles | Only HR can grant HR or administrator | `03_option2_and_documents_tests.sql` |
| Staff numbers and work emails | Generated number, unique and valid email, locked number | `02_staff_number_tests.sql` (5 checks) |
| Employee profile | Own record; personal phone and address only | `05_self_service_tests.sql` (5 checks) |
| Manager team view | Direct reports only | `rls_tests.sql` |
| HR documents | Policies for all; employee documents for HR and the employee when visible | `03_option2_and_documents_tests.sql` |
| Settings | Values with source and status; demo values verified | `04_settings_tests.sql` (6 checks) |
| Employee directory | HR only | Page check in `src/app/dashboard/employees` |

Checks: type check and lint pass; production build compiles every route (tested in a copy with fonts removed, because the sandbox cannot download fonts).

Not yet done:
- Run the database and app tests against a real Supabase test project.
- Sign in through the real login screen as each test role.
- Leave, payroll, recruitment, and the employee-facing learning features.
- Browser tests (Playwright) for each screen.

Setup notes: copy `.env.example` to `.env.local` and fill in the values. The service role key is used only on the server, by `src/lib/supabase/admin.ts`.

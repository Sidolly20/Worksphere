# WorkSphere — Learning Path and HR Starter Guide

Purpose: learn every part of WorkSphere well enough to explain it, rebuild it, and run HR for a new company from day one.
Read in order. Each module has: what it is, where it lives in the repository, the test that proves it, a practice task, and a question you should be able to answer without notes.

---

## Part A. The whole system on one page

**Who uses it**
- **Administrator:** creates accounts, sets roles. Sees accounts and roles only.
- **HR officer:** owns all employee information, documents, settings and approvals.
- **Manager:** sees their own record and the people who report to them.
- **Employee:** sees their own record and the documents HR has made visible to them.

**Where things live**
- **Browser:** what people see (pages, buttons, forms).
- **Next.js app (`src/`):** pages and the server code that checks who is logged in.
- **Supabase (the database and login):** stores every record and enforces the access rules. This is the final authority. If a rule is written here, nobody can get around it by changing the app.
- **Repository (`supabase/`, `.github/`):** the database schema, the rules, the tests, and the automatic test run.

**One request, step by step**
1. An employee opens their employee page.
2. The server checks who is logged in (login session).
3. The server asks the database for records.
4. The database applies the access rules and returns only the rows that person may see.
5. The page shows those rows. Anything else never leaves the database.

Key idea: **hiding a button is not security. The database rule is the security.**

---

## Part B. Learning modules

### Module 1. Running the tests and reading the results
- **What:** tests are small checks that run the rules as a real user would. A "PASS" means the rule held. A "FAIL" means the rule is wrong, or the test expectation is wrong. Check which one before you change anything.
- **Where:** `supabase/tests/`; the automatic run is `.github/workflows/db-access-tests.yml`.
- **Practice:** make one change to a rule on purpose, run the tests, read the failure, and undo the change.
- **Explain back:** why did the tests pass before the change and fail after it?

### Module 2. Logins, sessions and roles
- **What:** a login proves who you are. A session keeps you signed in. A role says what you may do. The role is stored on your account, not on your screen.
- **Where:** `src/lib/auth/authorization.ts`, `src/proxy.ts`, `profiles` table in `supabase/migrations/0001_worksphere_core.sql`.
- **Practice:** trace what happens when someone with the `manager` role opens the employee page.
- **Explain back:** why can't the browser simply say "I am an HR officer"?

### Module 3. Access rules (row-level security)
- **What:** each table has rules deciding which rows each role may read, add, change or delete. Anonymous visitors see nothing.
- **Where:** `0001_worksphere_core.sql` (employee records, profiles); `0003` (documents, audit).
- **Tests:** `rls_tests.sql` — 16 checks, including trying to open another person's record by changing the ID in the address.
- **Practice:** log in as each test person in your head and predict what they see before you run the test.
- **Explain back:** why does a manager see three records in the test, not one?

### Module 4. Staff numbers and work emails
- **What:** the database gives each new employee the next number (NX001, NX002 …). A number typed in is ignored and a number can't be changed later. Work emails must be unique and valid.
- **Where:** `0002_staff_number_and_email.sql`; tests in `02_staff_number_tests.sql` (6 checks).
- **Practice:** add three employees by hand in the SQL editor and watch the numbers.
- **Explain back:** who creates the mailbox, and who creates the staff number?

### Module 5. Accounts, invitations and the audit trail
- **What:** the administrator creates an account and sets a role. Every role change is recorded and nobody can erase the record. Only HR can grant the HR or administrator role.
- **Where:** `0003_option2_audit_and_hr_documents.sql` (audit table, guard against elevated roles); tests in `03_option2_and_documents_tests.sql`.
- **Practice:** change a role as administrator, then read the audit entry.
- **Explain back:** why can't an administrator promote themselves to HR?

### Module 6. HR documents
- **What:** company policies are visible to everyone signed in. Employee documents are visible to HR, and to the employee only when HR marks them visible. Managers and administrators see no employee documents.
- **Where:** `hr_documents` in `0003`; tests in `03_option2_and_documents_tests.sql`.
- **Practice:** write a policy, then an employee letter marked private, and check each role's view.
- **Explain back:** why does a manager see the leave policy but not an employee's letter?

### Module 7. Settings and verification
- **What:** leave, pay and compliance figures live in one settings table. Each has its source, an effective date and a status. Calculations use a value only when it is marked verified.
- **Where:** `0004_settings_with_status.sql`; tests in `04_settings_tests.sql`.
- **Demo note:** the values from HR are marked verified for the demo. When real staff join, HR re-checks each value and records its source. The mechanism stays the same.
- **Practice:** add a new setting marked "example" and try to use it in the calculation function. It should be refused.
- **Explain back:** why are rates kept in one table instead of typed into each employee's record?

### Module 8. Leave (next to build)
- **What:** each person's balance comes from their start date and the entitlement in settings. Leave requests go to the line manager, or to HR when policy says so. Nobody approves their own leave.
- **Learn first:** the leave types and entitlements in Module 7, and the approval rules you agreed.
- **Explain back:** who approves annual leave, who approves a long unpaid absence, and why?

### Module 9. Pay (later)
- **What:** pay is calculated from basic, housing and transport, using the pension, NHF and tax rules in settings. Each payslip is one row per employee per month.
- **Explain back:** why is the pension calculated on basic, housing and transport, not on basic alone?

### Module 10. Deployment and going live (later)
- **What:** the app and database move from demo to a real company only after the tests pass on a real Supabase project, real staff data is approved, and the administrator and HR rules are confirmed.
- **Explain back:** what must be true before a single real employee record is entered?

---

## Part C. HR starter guide for a new company (day one to first payroll)

You don't need HR work experience to start, but you need these facts about the company before you enter anything.

### Week 1: collect the facts
1. **Company details:** legal name, registration, address, email domain, payroll day.
2. **Structure:** departments, managers and who reports to whom.
3. **Policies:** leave rules, working hours, probation length, notice periods, disciplinary steps. Get them in writing.
4. **Pay:** salary bands per grade, allowances, deductions, pension and NHF arrangements.
5. **Sources:** for each rule, the official text or the company decision that sets it. Record it in the settings table.

### Week 2: set up the system
6. Enter the settings (Module 7). Mark each one verified only with its source.
7. Create the department and reporting structure.
8. Create the company's first accounts: the administrator, then HR.
9. HR adds the company policies as documents.

### Week 3: load the people
10. HR enters each employee record. The staff number is generated.
11. The administrator creates each login with the work email and role. The invitation goes to the employee, who sets their own password.
12. Check each person sees only what they should. Use the test list in Module 3 as your checklist.

### Week 4: first run
13. Record leave balances from start dates.
14. Run a test payroll for one month and check it by hand for two or three people.
15. Only then approve the first real payroll.

### Questions to ask any new company before you start
- Who approves leave, and who approves exceptions?
- What is the probation length, and is it written in the contract?
- Who holds the authority to grant system access?
- How long are records kept, and who decides?
- Which data is sensitive, such as medical notes or disciplinary cases?

### Rules that protect you as HR
- Keep every change in the audit trail. Never edit history to hide a mistake.
- Never enter real personal data into the demo or a test database.
- Never let one person both create the login and read everyone's records.
- If a figure is unclear, leave it as "to check" and record who will check it.

---

## Part D. Self-test (answer without notes)

1. Who can see an employee's salary, and why?
2. What happens when an administrator tries to make themselves HR?
3. Where is the final check that stops a manager reading another team's record?
4. Why does the staff number never change?
5. A policy changes. What do you update, and what do you leave alone?
6. What must be verified before the first real payroll?
7. Why are the tests run on every change?

If you can answer all seven and explain Module 3 to someone else, you understand the system. Then we move to leave, using the same method.

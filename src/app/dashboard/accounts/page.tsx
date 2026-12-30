import { connection } from 'next/server'
import Link from 'next/link'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import { changeRole, inviteAccount } from './actions'

export const instant = false

const MESSAGES: Record<string, string> = {
  invited: 'Invitation sent. The employee sets their own password from the email.',
  role_changed: 'Role updated and recorded in the audit log.',
  invalid: 'Please check the details you entered.',
  invite: 'The invitation could not be sent. Check the email address.',
  profile: 'No employee record has this staff number, so the login was removed.',
  mismatch: 'The email does not match the work email on that staff record.',
  role_refused: 'The database refused this change.',
  norows: 'That account could not be found.',
}

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  await connection()
  const actor = await requireRole(['administrator', 'hr_officer'])
  const params = await searchParams
  const supabase = await createClient()

  const { data: accounts } = await supabase
    .from('profiles')
    .select('id, full_name, role, employee_number')
    .order('full_name', { ascending: true })

  const { data: audit } = await supabase
    .from('audit_events')
    .select('id, action, old_value, new_value, created_at')
    .order('created_at', { ascending: false })
    .limit(50)

  const roleOptions = actor.role === 'hr_officer'
    ? ['employee', 'manager', 'hr_officer', 'administrator']
    : ['employee', 'manager']

  const message = params.ok ? MESSAGES[params.ok] : params.error ? MESSAGES[params.error] : null

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
        <div className="mx-auto max-w-[1100px]">
          <Link href="/dashboard" className="text-sm text-blue-600">← Dashboard</Link>
          <p className="mt-3 text-xs font-semibold tracking-widest text-blue-600">ACCOUNTS AND ROLES</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">User Accounts</h1>
          <p className="mt-2 text-sm text-slate-500">
            Accounts and roles only. Employee records are held by HR.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-9">
        {message && (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>
        )}

        {actor.role === 'administrator' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-semibold text-slate-900">Create a login</h2>
            <p className="mt-1 text-sm text-slate-500">
              The employee receives an invitation email and chooses their own password. You never see or set it.
            </p>
            <form action={inviteAccount} className="mt-4 grid gap-3 md:grid-cols-2">
              <input name="full_name" required placeholder="Full name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input name="email" type="email" required placeholder="Work email" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input name="employee_number" required placeholder="Staff number, e.g. NX006" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select name="role" required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
              </select>
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white md:col-span-2">
                Send invitation
              </button>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-slate-900">Accounts</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th className="py-2">Staff number</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Change role</th>
                </tr>
              </thead>
              <tbody>
                {(accounts ?? []).map((a) => (
                  <tr key={a.id} className="border-t border-slate-100">
                    <td className="py-2">{a.full_name}</td>
                    <td className="py-2">{a.employee_number ?? '—'}</td>
                    <td className="py-2">{a.role}</td>
                    <td className="py-2">
                      <form action={changeRole} className="flex gap-2">
                        <input type="hidden" name="id" value={a.id} />
                        <select name="role" defaultValue={a.role} className="rounded border border-slate-300 px-2 py-1 text-sm">
                          {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <button type="submit" className="rounded border border-slate-300 px-3 py-1 text-sm">Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-slate-900">Audit log</h2>
          <p className="mt-1 text-sm text-slate-500">Every role change. Entries cannot be edited or deleted.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {(audit ?? []).length === 0 && <li className="text-slate-500">No changes recorded yet.</li>}
            {(audit ?? []).map((e) => (
              <li key={e.id} className="border-t border-slate-100 pt-2">
                <span className="text-slate-500">{new Date(e.created_at).toLocaleString('en-GB')}</span>
                {' · '}{e.action}{' · '}
                {JSON.stringify(e.old_value)} → {JSON.stringify(e.new_value)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}

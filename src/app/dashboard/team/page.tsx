import { connection } from 'next/server'
import Link from 'next/link'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'

export const instant = false

export default async function TeamPage() {
  await connection()
  const me = await requireRole(['manager'])
  const supabase = await createClient()

  // The database limits this to direct reports. The filter below only states the intent.
  const { data: team } = me.employee_number
    ? await supabase
        .from('employee_records')
        .select('employee_number, first_name, last_name, department, job_title, employment_status')
        .eq('reports_to_employee_number', me.employee_number)
        .order('last_name', { ascending: true })
    : { data: [] }

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/dashboard" className="text-sm text-blue-600">← Dashboard</Link>
          <p className="mt-3 text-xs font-semibold tracking-widest text-blue-600">MY TEAM</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">Direct reports</h1>
          <p className="mt-2 text-sm text-slate-500">Only the people who report to you. Pay and confidential HR information are not shown.</p>
        </div>
      </header>
      <div className="mx-auto max-w-[1000px] px-5 py-8 md:px-9">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          {(team ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No one reports to you yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="py-2">Staff number</th><th className="py-2">Name</th><th className="py-2">Job title</th><th className="py-2">Department</th><th className="py-2">Status</th></tr>
              </thead>
              <tbody>
                {(team ?? []).map((t) => (
                  <tr key={t.employee_number} className="border-t border-slate-100">
                    <td className="py-2">{t.employee_number}</td>
                    <td className="py-2">{t.first_name} {t.last_name}</td>
                    <td className="py-2">{t.job_title}</td>
                    <td className="py-2">{t.department}</td>
                    <td className="py-2">{t.employment_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  )
}

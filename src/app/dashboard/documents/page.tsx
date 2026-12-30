import { connection } from 'next/server'
import Link from 'next/link'
import { requireUser } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import { createDocument } from './actions'

export const instant = false

const MESSAGES: Record<string, string> = {
  saved: 'Document saved.',
  invalid: 'Please check the title and category.',
  needs_staff_number: 'Employee documents need a valid staff number, such as NX001.',
  save: 'The document could not be saved.',
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  await connection()
  const me = await requireUser()
  const params = await searchParams
  const supabase = await createClient()

  // The database decides which documents this person may see.
  const { data: docs } = await supabase
    .from('hr_documents')
    .select('id, title, category, employee_number, visible_to_employee, body, created_at')
    .order('created_at', { ascending: false })

  const message = params.ok ? MESSAGES[params.ok] : params.error ? MESSAGES[params.error] : null

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/dashboard" className="text-sm text-blue-600">← Dashboard</Link>
          <p className="mt-3 text-xs font-semibold tracking-widest text-blue-600">HR DOCUMENTS</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
            {me.role === 'hr_officer' ? 'Policies and employee documents' : 'My documents and company policies'}
          </h1>
        </div>
      </header>

      <div className="mx-auto max-w-[1000px] space-y-6 px-5 py-8 md:px-9">
        {message && (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>
        )}

        {me.role === 'hr_officer' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-semibold text-slate-900">Write a document</h2>
            <form action={createDocument} className="mt-4 grid gap-3">
              <input name="title" required maxLength={150} placeholder="Title" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <div className="grid gap-3 md:grid-cols-3">
                <select name="category" required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="policy">Company policy</option>
                  <option value="letter">Letter to an employee</option>
                  <option value="employee_document">Employee document</option>
                </select>
                <input name="employee_number" placeholder="Staff number (not needed for policies)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" name="visible_to_employee" /> Visible to the employee
                </label>
              </div>
              <textarea name="body" rows={5} maxLength={20000} placeholder="Text of the document" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button type="submit" className="justify-self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save document</button>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-slate-900">Documents</h2>
          <ul className="mt-4 space-y-4">
            {(docs ?? []).length === 0 && <li className="text-sm text-slate-500">No documents available.</li>}
            {(docs ?? []).map((d) => (
              <li key={d.id} className="border-t border-slate-100 pt-4">
                <p className="font-semibold text-slate-900">{d.title}</p>
                <p className="text-xs text-slate-500">
                  {d.category.replace('_', ' ')}{d.employee_number ? ` · ${d.employee_number}` : ''}
                  {me.role === 'hr_officer' && ` · ${d.visible_to_employee ? 'visible to employee' : 'HR only'}`}
                </p>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{d.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}

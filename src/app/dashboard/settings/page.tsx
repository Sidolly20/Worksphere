import { connection } from 'next/server'
import Link from 'next/link'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import { updateSetting } from './actions'

export const instant = false

const MESSAGES: Record<string, string> = {
  saved: 'Setting saved.',
  invalid: 'Enter a number, and a source note.',
  save: 'The setting could not be saved.',
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  await connection()
  const me = await requireRole(['administrator', 'hr_officer'])
  const params = await searchParams
  const supabase = await createClient()

  const { data: settings } = await supabase
    .from('org_settings')
    .select('key, label, value, value_text, unit, source, status, effective_from, note')
    .order('key', { ascending: true })

  const message = params.ok ? MESSAGES[params.ok] : params.error ? MESSAGES[params.error] : null

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
        <div className="mx-auto max-w-[1100px]">
          <Link href="/dashboard" className="text-sm text-blue-600">← Dashboard</Link>
          <p className="mt-3 text-xs font-semibold tracking-widest text-blue-600">SYSTEM SETTINGS</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">Leave, pay and compliance settings</h1>
          <p className="mt-2 text-sm text-slate-500">
            Calculations use these values. Each one records its source. {me.role === 'hr_officer' ? 'You can change values and sources.' : 'Read-only for administrators.'}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-9">
        {message && (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>
        )}
        <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-6">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-2">Setting</th><th className="py-2">Value</th><th className="py-2">Unit</th><th className="py-2">Source</th>{me.role === 'hr_officer' && <th className="py-2">Update</th>}</tr>
            </thead>
            <tbody>
              {(settings ?? []).map((s) => (
                <tr key={s.key} className="border-t border-slate-100 align-top">
                  <td className="py-2">
                    {s.label}
                    {s.note && <p className="text-xs text-slate-500">{s.note}</p>}
                  </td>
                  <td className="py-2">{s.value ?? s.value_text ?? '—'}</td>
                  <td className="py-2">{s.unit}</td>
                  <td className="py-2 text-xs text-slate-600">{s.source}</td>
                  {me.role === 'hr_officer' && (
                    <td className="py-2">
                      <form action={updateSetting} className="grid gap-1">
                        <input type="hidden" name="key" value={s.key} />
                        <input name="value" defaultValue={s.value ?? ''} className="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input name="source" defaultValue={s.source} required className="rounded border border-slate-300 px-2 py-1 text-xs" />
                        <button type="submit" className="justify-self-start rounded border border-slate-300 px-3 py-1 text-xs">Save</button>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}

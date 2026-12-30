import { connection } from 'next/server'
import Link from 'next/link'
import { requireUser } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import { updatePersonalContact } from './actions'

export const instant = false

const MESSAGES: Record<string, string> = {
  saved: 'Your contact details are saved.',
  save: 'Your details could not be saved. Try again.',
  no_record: 'No employee record is linked to your login yet. Ask HR.',
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  await connection()
  const me = await requireUser()
  const params = await searchParams
  const supabase = await createClient()

  const { data: record } = me.employee_number
    ? await supabase
        .from('employee_records')
        .select('employee_number, first_name, middle_name, last_name, work_email, department, job_title, employment_type, employment_status, hire_date, work_location, personal_phone, personal_address')
        .eq('employee_number', me.employee_number)
        .maybeSingle()
    : { data: null }

  const message = params.ok ? MESSAGES[params.ok] : params.error ? MESSAGES[params.error] : null

  return (
    <main className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
        <div className="mx-auto max-w-[900px]">
          <Link href="/dashboard" className="text-sm text-blue-600">← Dashboard</Link>
          <p className="mt-3 text-xs font-semibold tracking-widest text-blue-600">MY PROFILE</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">{me.full_name}</h1>
        </div>
      </header>

      <div className="mx-auto max-w-[900px] space-y-6 px-5 py-8 md:px-9">
        {message && (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>
        )}

        {!record ? (
          <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Your employee record is not available yet. HR can link your login to your staff number.
          </section>
        ) : (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-semibold text-slate-900">Work details (managed by HR)</h2>
              <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                <div><dt className="text-slate-500">Staff number</dt><dd>{record.employee_number}</dd></div>
                <div><dt className="text-slate-500">Name</dt><dd>{[record.first_name, record.middle_name, record.last_name].filter(Boolean).join(' ')}</dd></div>
                <div><dt className="text-slate-500">Department</dt><dd>{record.department}</dd></div>
                <div><dt className="text-slate-500">Job title</dt><dd>{record.job_title}</dd></div>
                <div><dt className="text-slate-500">Employment type</dt><dd>{record.employment_type}</dd></div>
                <div><dt className="text-slate-500">Status</dt><dd>{record.employment_status}</dd></div>
                <div><dt className="text-slate-500">Start date</dt><dd>{record.hire_date}</dd></div>
                <div><dt className="text-slate-500">Work location</dt><dd>{record.work_location}</dd></div>
                <div><dt className="text-slate-500">Work email</dt><dd>{record.work_email}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-slate-500">To change any of these, contact HR.</p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-semibold text-slate-900">My contact details</h2>
              <form action={updatePersonalContact} className="mt-4 grid gap-3">
                <label className="text-sm text-slate-700">
                  Personal phone
                  <input name="personal_phone" defaultValue={record.personal_phone ?? ''} maxLength={30}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <label className="text-sm text-slate-700">
                  Home address
                  <textarea name="personal_address" defaultValue={record.personal_address ?? ''} maxLength={200} rows={3}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <button type="submit" className="justify-self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                  Save contact details
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </main>
  )
}

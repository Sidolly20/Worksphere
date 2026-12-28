
import { connection } from 'next/server'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import EmployeeDirectory from '@/components/employee-directory'

export const instant = false

export default async function EmployeeRecordsPage() {
    await connection()

    await requireRole(['administrator', 'hr_officer'])

    const supabase = await createClient()

    const { data: employees, error } = await supabase
        .from('employee_records')
        .select(`
      id,
      employee_number,
      first_name,
      middle_name,
      last_name,
      work_email,
      department,
      job_title,
      employment_type,
      employment_status,
      hire_date,
      work_location,
      reports_to_employee_number
    `)
        .order('last_name', { ascending: true })

    return (
        <main className="min-h-screen bg-[#f5f7fb]">
            <header className="border-b border-slate-200 bg-white px-5 py-6 md:px-9">
                <div className="mx-auto max-w-[1400px]">
                    <p className="text-xs font-semibold tracking-widest text-blue-600">
                        HUMAN RESOURCES / HR ADMINISTRATION
                    </p>
                    <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
                        Employee Records
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Maintain and review authorised employee information at NEXORA
                        BUSINESS SOLUTIONS.
                    </p>
                </div>
            </header>

            <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-9">
                {error ? (
                    <section className="rounded-xl border border-red-200 bg-white p-6">
                        <h2 className="font-semibold text-red-700">
                            Unable to load employee records
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            The database request could not be completed. Please check the
                            database permissions and try again.
                        </p>
                    </section>
                ) : (
                    <EmployeeDirectory employees={employees ?? []} />
                )}
            </div>
        </main>
    )
}

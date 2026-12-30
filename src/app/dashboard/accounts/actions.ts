'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const PAGE = '/dashboard/accounts'
const ADMIN_ASSIGNABLE = ['employee', 'manager'] as const

// Administrator creates a login for an employee. The employee sets their own password from the invitation email.
export async function inviteAccount(formData: FormData) {
  await requireRole(['administrator'])

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const fullName = String(formData.get('full_name') ?? '').trim()
  const employeeNumber = String(formData.get('employee_number') ?? '').trim().toUpperCase()
  const role = String(formData.get('role') ?? '')

  if (!email.includes('@') || !fullName || !/^NX\d{3,}$/.test(employeeNumber)
      || !(ADMIN_ASSIGNABLE as readonly string[]).includes(role)) {
    redirect(`${PAGE}?error=invalid`)
  }

  const admin = createAdminClient()

  // The invite email must be the work email on that staff record.
  const { data: record, error: recordError } = await admin
    .from('employee_records')
    .select('work_email')
    .eq('employee_number', employeeNumber)
    .maybeSingle()
  if (recordError || !record || record.work_email?.trim().toLowerCase() !== email) {
    redirect(`${PAGE}?error=mismatch`)
  }
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/login`,
  })
  if (inviteError || !invited.user) {
    redirect(`${PAGE}?error=invite`)
  }

  // Link the login to the employee number. If the number does not exist, the database refuses and we remove the new login.
  const { error: profileError } = await admin.from('profiles').insert({
    id: invited.user.id,
    full_name: fullName,
    role,
    employee_number: employeeNumber,
  })
  if (profileError) {
    await admin.auth.admin.deleteUser(invited.user.id)
    redirect(`${PAGE}?error=profile`)
  }

  revalidatePath(PAGE)
  redirect(`${PAGE}?ok=invited`)
}

// Change a role. The database decides what is allowed, and records the change in the audit log.
export async function changeRole(formData: FormData) {
  const actor = await requireRole(['administrator', 'hr_officer'])

  const id = String(formData.get('id') ?? '')
  const role = String(formData.get('role') ?? '')
  const allowed = actor.role === 'hr_officer'
    ? ['employee', 'manager', 'hr_officer', 'administrator']
    : ['employee', 'manager']
  if (!id || !allowed.includes(role)) {
    redirect(`${PAGE}?error=invalid`)
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', id)
    .select('id')

  if (error) {
    redirect(`${PAGE}?error=role_refused`)
  }
  if (!data || data.length === 0) {
    redirect(`${PAGE}?error=norows`)
  }

  revalidatePath(PAGE)
  redirect(`${PAGE}?ok=role_changed`)
}

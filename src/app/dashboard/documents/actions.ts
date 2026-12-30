'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'

const PAGE = '/dashboard/documents'
const CATEGORIES = ['policy', 'letter', 'employee_document'] as const

// HR writes a company policy, a letter, or an employee document. Visibility to the employee is HR's choice.
export async function createDocument(formData: FormData) {
  const actor = await requireRole(['hr_officer'])

  const title = String(formData.get('title') ?? '').trim().slice(0, 150)
  const category = String(formData.get('category') ?? '')
  const employeeNumber = String(formData.get('employee_number') ?? '').trim().toUpperCase()
  const visible = formData.get('visible_to_employee') === 'on'
  const body = String(formData.get('body') ?? '').slice(0, 20000)

  if (!title || !(CATEGORIES as readonly string[]).includes(category)) {
    redirect(`${PAGE}?error=invalid`)
  }
  if (category !== 'policy' && !/^NX\d{3,}$/.test(employeeNumber)) {
    redirect(`${PAGE}?error=needs_staff_number`)
  }

  const supabase = await createClient()
  const { error } = await supabase.from('hr_documents').insert({
    title,
    category,
    employee_number: category === 'policy' ? null : employeeNumber,
    visible_to_employee: category === 'policy' ? false : visible,
    body,
    created_by: actor.id,
  })
  if (error) {
    redirect(`${PAGE}?error=save`)
  }

  revalidatePath(PAGE)
  redirect(`${PAGE}?ok=saved`)
}

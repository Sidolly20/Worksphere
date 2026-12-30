'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'

const PAGE = '/dashboard/profile'

// An employee changes only their personal contact details. The database refuses anything else.
export async function updatePersonalContact(formData: FormData) {
  const me = await requireUser()
  if (!me.employee_number) {
    redirect(`${PAGE}?error=no_record`)
  }

  const phone = String(formData.get('personal_phone') ?? '').trim().slice(0, 30)
  const address = String(formData.get('personal_address') ?? '').trim().slice(0, 200)

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('employee_records')
    .update({ personal_phone: phone || null, personal_address: address || null })
    .eq('employee_number', me.employee_number)
    .select('id')

  if (error || !data || data.length === 0) {
    redirect(`${PAGE}?error=save`)
  }

  revalidatePath(PAGE)
  redirect(`${PAGE}?ok=saved`)
}

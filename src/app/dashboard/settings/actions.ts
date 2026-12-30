'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/authorization'
import { createClient } from '@/lib/supabase/server'

const PAGE = '/dashboard/settings'

// HR changes a setting's value and its source note. Settings are read-only for administrators.
export async function updateSetting(formData: FormData) {
  await requireRole(['hr_officer'])

  const key = String(formData.get('key') ?? '')
  const raw = String(formData.get('value') ?? '').trim()
  const source = String(formData.get('source') ?? '').trim().slice(0, 300)
  const value = raw === '' ? null : Number(raw)

  if (!key || (value !== null && !Number.isFinite(value)) || !source) {
    redirect(`${PAGE}?error=invalid`)
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('org_settings')
    .update({ value, source, updated_at: new Date().toISOString() })
    .eq('key', key)
    .select('key')

  if (error || !data || data.length === 0) {
    redirect(`${PAGE}?error=save`)
  }

  revalidatePath(PAGE)
  redirect(`${PAGE}?ok=saved`)
}

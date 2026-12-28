import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type WorkSphereRole =
    | 'administrator'
    | 'hr_officer'
    | 'manager'
    | 'employee'

export interface WorkSphereProfile {
    id: string
    full_name: string
    role: WorkSphereRole
    employee_number: string | null
}

const validRoles: WorkSphereRole[] = [
    'administrator',
    'hr_officer',
    'manager',
    'employee',
]

export async function getCurrentProfile(): Promise<WorkSphereProfile | null> {
    const supabase = await createClient()

    const { data: claims, error: claimsError } =
        await supabase.auth.getClaims()

    if (claimsError || !claims?.claims?.sub) {
        return null
    }

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, employee_number')
        .eq('id', claims.claims.sub)
        .maybeSingle()

    if (error || !profile || !validRoles.includes(profile.role as WorkSphereRole)) {
        return null
    }

    return {
        id: profile.id,
        full_name: profile.full_name,
        role: profile.role as WorkSphereRole,
        employee_number: profile.employee_number,
    }
}

export async function requireUser(): Promise<WorkSphereProfile> {
    const profile = await getCurrentProfile()

    if (!profile) {
        redirect('/login')
    }

    return profile
}

export async function requireRole(
    allowedRoles: WorkSphereRole[]
): Promise<WorkSphereProfile> {
    const profile = await requireUser()

    if (!allowedRoles.includes(profile.role)) {
        redirect('/dashboard')
    }

    return profile
}
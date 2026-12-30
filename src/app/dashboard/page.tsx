
import { connection } from 'next/server'
import { requireUser } from '@/lib/auth/authorization'
import LogoutButton from '@/components/logout-button'
import ResponsiveDashboard from '@/components/responsive-dashboard'

export const instant = false

type WorkSphereRole =
  | 'administrator'
  | 'hr_officer'
  | 'manager'
  | 'employee'

type NavigationItem = {
  name: string
  icon: string
  active?: boolean
  href?: string
}

type NavigationSection = {
  heading: string
  items: NavigationItem[]
}

const roleDetails = {
  administrator: {
    title: 'Administrator Workspace',
    description: 'Manage system accounts, roles and organisation configuration.',
  },
  hr_officer: {
    title: 'HR Officer Workspace',
    description: 'Manage employee records and authorised HR operations.',
  },
  manager: {
    title: 'Manager Workspace',
    description: 'Oversee your team and manage workplace requests.',
  },
  employee: {
    title: 'Employee Workspace',
    description: 'Access your employee information and workplace services.',
  },
} satisfies Record<WorkSphereRole, { title: string; description: string }>

const navigation: Record<WorkSphereRole, NavigationSection[]> = {
  administrator: [
    {
      heading: 'WORKSPACE',
      items: [
        { name: 'Overview', icon: '◫', active: true },
        { name: 'Organisation', icon: '⌂' },
        { name: 'User Accounts', icon: '♙', href: '/dashboard/accounts' },
        { name: 'Roles & Permissions', icon: '◇' },
      ],
    },
    {
      heading: 'HUMAN RESOURCES',
      items: [
        { name: 'Recruitment', icon: '＋' },
        { name: 'Onboarding', icon: '↗' },
        { name: 'Attendance', icon: '◷' },
        { name: 'Leave Management', icon: '▤' },
        { name: 'Performance', icon: '◎' },
        { name: 'Learning & Development', icon: '▱' },
      ],
    },
    {
      heading: 'SYSTEM',
      items: [
        { name: 'Reports & Analytics', icon: '▥' },
        { name: 'System Settings', icon: '⚙', href: '/dashboard/settings' },
        { name: 'Audit Logs', icon: '≡', href: '/dashboard/accounts' },
      ],
    },
  ],

  hr_officer: [
    {
      heading: 'HR WORKSPACE',
      items: [
        { name: 'Overview', icon: '◫', active: true },
        { name: 'HR Administration', icon: '▤' },
        { name: 'Employee Records', icon: '♧', href: '/dashboard/employees' },
        { name: 'HR Documents', icon: '≡', href: '/dashboard/documents' },
        { name: 'User Accounts', icon: '♙', href: '/dashboard/accounts' },
        { name: 'System Settings', icon: '⚙', href: '/dashboard/settings' },
        { name: 'HR Planning', icon: '⌂' },
      ],
    },
    {
      heading: 'TALENT MANAGEMENT',
      items: [
        { name: 'Recruitment & Selection', icon: '＋' },
        { name: 'Onboarding', icon: '↗' },
        { name: 'Performance Management', icon: '◎' },
        { name: 'Learning & Development', icon: '▱' },
        { name: 'Employee Engagement', icon: '♡' },
        { name: 'Organisational Development', icon: '◇' },
      ],
    },
    {
      heading: 'EMPLOYEE OPERATIONS',
      items: [
        { name: 'Employee Relations', icon: '♙' },
        { name: 'Compensation & Benefits', icon: '₦' },
        { name: 'Attendance Management', icon: '◷' },
        { name: 'Leave Administration', icon: '▤' },
        { name: 'Separation Management', icon: '↗' },
        { name: 'Health & Safety', icon: '＋' },
        { name: 'Industrial Relations', icon: '◇' },
      ],
    },
    {
      heading: 'GOVERNANCE & INTELLIGENCE',
      items: [
        { name: 'HR Analytics', icon: '▥' },
        { name: 'HR Compliance', icon: '✓' },
        { name: 'HR Policy Management', icon: '≡' },
        { name: 'HR Budgeting', icon: '₦' },
        { name: 'HR Technology', icon: '⚙' },
      ],
    },
  ],

  manager: [
    {
      heading: 'MANAGER WORKSPACE',
      items: [
        { name: 'Overview', icon: '◫', active: true },
        { name: 'My Team', icon: '♙', href: '/dashboard/team' },
        { name: 'Team Attendance', icon: '◷' },
      ],
    },
    {
      heading: 'TEAM MANAGEMENT',
      items: [
        { name: 'Leave Approvals', icon: '▤' },
        { name: 'Performance Reviews', icon: '◎' },
        { name: 'Team Development', icon: '▱' },
        { name: 'Team Reports', icon: '▥' },
      ],
    },
  ],

  employee: [
    {
      heading: 'MY WORKSPACE',
      items: [
        { name: 'Overview', icon: '◫', active: true },
        { name: 'My Profile', icon: '♙', href: '/dashboard/profile' },
        { name: 'My Documents', icon: '▤', href: '/dashboard/documents' },
      ],
    },
    {
      heading: 'WORKPLACE SERVICES',
      items: [
        { name: 'Request Leave', icon: '↗' },
        { name: 'My Attendance', icon: '◷' },
        { name: 'My Performance', icon: '◎' },
        { name: 'Learning Centre', icon: '▱' },
      ],
    },
  ],
}

const overviewCards = {
  administrator: [
    { label: 'Planned Employees', value: '100', note: 'Demo workforce', icon: '♙' },
    { label: 'Departments', value: '05', note: 'Organisation structure', icon: '⌂' },
    { label: 'System Accounts', value: '04', note: 'Created test accounts', icon: '♧' },
    { label: 'HR Domains', value: '20', note: 'Functional domains', icon: '▦' },
  ],
  hr_officer: [
    { label: 'Employee Records', value: '—', note: 'Awaiting workforce records', icon: '♙' },
    { label: 'Open HR Cases', value: '—', note: 'Live case tracking pending', icon: '◇' },
    { label: 'Recruitment', value: '—', note: 'Active vacancies pending', icon: '＋' },
    { label: 'Pending HR Requests', value: '—', note: 'Workflow connection pending', icon: '▤' },
  ],
  manager: [
    { label: 'Team Members', value: '—', note: 'Team records pending', icon: '♙' },
    { label: 'Leave Requests', value: '—', note: 'Approval workflow pending', icon: '▤' },
    { label: 'Attendance', value: '—', note: 'Team attendance pending', icon: '◷' },
    { label: 'Performance Reviews', value: '—', note: 'Review records pending', icon: '◎' },
  ],
  employee: [
    { label: 'My Profile', value: 'Active', note: 'Account profile available', icon: '♙' },
    { label: 'Leave Balance', value: '—', note: 'Leave records pending', icon: '▤' },
    { label: 'Attendance', value: '—', note: 'Attendance records pending', icon: '◷' },
    { label: 'Learning Progress', value: '—', note: 'Learning Centre pending', icon: '▱' },
  ],
} satisfies Record<
  WorkSphereRole,
  { label: string; value: string; note: string; icon: string }[]
>

export default async function DashboardPage() {
  await connection()

  const profile = await requireUser()

  const details = roleDetails[profile.role]
  const firstName = profile.full_name.trim().split(' ')[0]
  const cards = overviewCards[profile.role]

  const sidebar = (
    <>
      {/* LOGO */}
      <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
          W
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-wide">WorkSphere</h1>
          <p className="text-[10px] tracking-widest text-slate-400">
            WORKPLACE SYSTEM
          </p>
        </div>
      </div>

      {/* ORGANISATION */}
      <div className="shrink-0 border-b border-white/10 px-5 py-5">
        <p className="text-[10px] font-semibold tracking-widest text-slate-500">
          ORGANISATION
        </p>
        <p className="mt-2 text-sm font-semibold">
          NEXORA BUSINESS SOLUTIONS
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Main Workspace
        </p>
      </div>

      {/* ROLE-SPECIFIC NAVIGATION */}
      <nav className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-4 py-6">
        {navigation[profile.role].map((section) => (
          <div key={section.heading}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-slate-500">
              {section.heading}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const hasLink = Boolean(item.href)

                return (
                  <a
                    key={item.name}
                    href={item.href}
                    title={
                      item.active
                        ? 'Current page'
                        : hasLink
                          ? 'Open Employee Records'
                          : 'Coming soon'
                    }
                    aria-disabled={!item.active && !hasLink}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${item.active
                        ? 'bg-blue-600 font-semibold text-white'
                        : hasLink
                          ? 'font-medium text-slate-300 transition hover:bg-white/10 hover:text-white'
                          : 'cursor-not-allowed text-slate-400'
                      }`}
                  >
                    <span className="w-5 text-center text-base">
                      {item.icon}
                    </span>

                    <span>{item.name}</span>

                    {!item.active && !hasLink && (
                      <span className="ml-auto text-[9px] text-slate-600">
                        SOON
                      </span>
                    )}
                  </a>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* PROFILE AND LOGOUT */}
      <div className="relative z-10 shrink-0 border-t border-white/10 bg-[#101b2d] p-4 pb-6">
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500 text-sm font-bold">
            {profile.full_name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {profile.full_name}
            </p>
            <p className="text-xs text-slate-400">
              {details.title}
            </p>
          </div>
        </div>

        <LogoutButton />
      </div>
    </>
  )

  return (
    <ResponsiveDashboard sidebar={sidebar}>
      <main className="min-w-0">

        {/* TOP BAR */}
        <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 pl-[68px] md:px-9">
          <div>
            <p className="text-xs text-slate-500">
              NEXORA BUSINESS SOLUTIONS
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {details.title}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 sm:inline">
              ● System foundation
            </span>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              {profile.full_name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-9">

          {/* WELCOME */}
          <div className="mb-8">
            <p className="text-sm font-medium text-blue-600">
              YOUR WORKSPACE
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              Welcome back, {firstName}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {details.description}
            </p>
          </div>

          {/* ROLE-SPECIFIC OVERVIEW CARDS */}
          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{card.label}</p>
                  <span className="text-xl text-blue-600">{card.icon}</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {card.value}
                </p>

                <p className="mt-2 text-xs text-slate-400">{card.note}</p>
              </div>
            ))}
          </div>

          {/* ADMINISTRATOR DASHBOARD */}
          {profile.role === 'administrator' && (
            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Organisation Overview
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      NEXORA BUSINESS SOLUTIONS
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    Demo organisation
                  </span>
                </div>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {[
                    'Human Resources',
                    'Finance',
                    'Operations',
                    'Marketing',
                    'Information Technology',
                  ].map((department, index) => (
                    <div
                      key={department}
                      className="flex items-center gap-3 rounded-lg border border-slate-100 p-4"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 font-bold text-blue-700">
                        {String(index + 1).padStart(2, '0')}
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {department}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Department structure planned
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  System Foundation
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Initial development progress
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    ['Application setup', 'Complete'],
                    ['Supabase connection', 'Complete'],
                    ['Authentication', 'Complete'],
                    ['Administrator profile', 'Complete'],
                    ['Role permissions', 'In progress'],
                    ['HR modules', 'Pending'],
                  ].map(([name, status]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between gap-3"
                    >
                      <p className="text-sm text-slate-600">{name}</p>
                      <span
                        className={`shrink-0 text-xs font-semibold ${status === 'Complete'
                            ? 'text-green-600'
                            : status === 'In progress'
                              ? 'text-blue-600'
                              : 'text-slate-400'
                          }`}
                      >
                        {status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* HR OFFICER DASHBOARD */}
          {profile.role === 'hr_officer' && (
            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      HR Operations Overview
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Workforce administration and employee lifecycle
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    HR workspace
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Employee Administration', 'Maintain authorised employee records and employment information.'],
                    ['Talent Acquisition', 'Manage recruitment, selection and onboarding processes.'],
                    ['Employee Experience', 'Coordinate engagement, employee relations and development.'],
                    ['Workforce Operations', 'Manage attendance, leave and employee lifecycle activities.'],
                    ['HR Governance', 'Maintain policies, compliance and industrial relations processes.'],
                    ['Workforce Intelligence', 'Support workforce planning, analytics and HR budgeting.'],
                  ].map(([title, description]) => (
                    <div
                      key={title}
                      className="rounded-lg border border-slate-100 p-4"
                    >
                      <h4 className="text-sm font-semibold text-slate-800">
                        {title}
                      </h4>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  HR Priorities
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Areas to monitor in the HR workspace
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    ['Employee data quality', 'Awaiting records'],
                    ['Recruitment pipeline', 'Not configured'],
                    ['Leave administration', 'Not configured'],
                    ['Employee relations cases', 'Not configured'],
                    ['HR compliance reviews', 'Not configured'],
                    ['Workforce reporting', 'Not configured'],
                  ].map(([name, status]) => (
                    <div key={name}>
                      <p className="text-sm font-medium text-slate-700">
                        {name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {status}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* MANAGER DASHBOARD */}
          {profile.role === 'manager' && (
            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                <h3 className="font-bold text-slate-900">
                  Team Management
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Your team activity and management responsibilities
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Team Overview', 'View your assigned employees and team structure.'],
                    ['Leave Approvals', 'Review and respond to employee leave requests.'],
                    ['Attendance Monitoring', 'Monitor attendance information for your team.'],
                    ['Performance Management', 'Coordinate employee performance reviews.'],
                  ].map(([title, description]) => (
                    <div
                      key={title}
                      className="rounded-lg border border-slate-100 p-4"
                    >
                      <h4 className="text-sm font-semibold text-slate-800">
                        {title}
                      </h4>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  Management Priorities
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Team activity summary
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    'Pending leave approvals',
                    'Attendance exceptions',
                    'Upcoming performance reviews',
                    'Team development activities',
                  ].map((item) => (
                    <div key={item}>
                      <p className="text-sm text-slate-700">{item}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Awaiting workflow connection
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* EMPLOYEE DASHBOARD */}
          {profile.role === 'employee' && (
            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                <h3 className="font-bold text-slate-900">
                  My Workplace
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Your personal workplace information and services
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    ['My Profile', 'View your employment and personal information.'],
                    ['Leave Services', 'Submit leave requests and review leave information.'],
                    ['Attendance', 'Access your attendance information.'],
                    ['Performance', 'Review performance objectives and feedback.'],
                    ['My Documents', 'Access authorised employment documents.'],
                    ['Learning Centre', 'Develop your workplace and HR knowledge.'],
                  ].map(([title, description]) => (
                    <div
                      key={title}
                      className="rounded-lg border border-slate-100 p-4"
                    >
                      <h4 className="text-sm font-semibold text-slate-800">
                        {title}
                      </h4>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  My Workplace Activity
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Personal service information
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    'Leave balance',
                    'Recent attendance',
                    'Performance objectives',
                    'Learning progress',
                  ].map((item) => (
                    <div key={item}>
                      <p className="text-sm text-slate-700">{item}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Information not yet connected
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* LEARNING CENTRE */}
          <section className="mt-6 flex flex-col justify-between gap-5 rounded-xl bg-[#14233a] p-6 text-white md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold tracking-widest text-blue-300">
                WORKSPHERE LEARNING CENTRE
              </p>

              <h3 className="mt-2 text-xl font-bold">
                Learn the practice behind the process.
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                WorkSphere combines workplace administration with practical
                HR learning, process simulations and assessments.
              </p>
            </div>

            <span className="w-fit rounded-lg border border-white/20 px-4 py-2 text-xs text-slate-300">
              Coming in a later development stage
            </span>
          </section>

          <footer className="mt-9 flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:justify-between">
            <span>WorkSphere · Intelligent Workplace Administration</span>
            <span>NEXORA BUSINESS SOLUTIONS · Demo Environment</span>
          </footer>

        </div>
      </main>
    </ResponsiveDashboard>
  )
}

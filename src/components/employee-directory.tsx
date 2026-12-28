
'use client'

import { useMemo, useState } from 'react'

interface Employee {
    id: string
    employee_number: string
    first_name: string
    middle_name: string | null
    last_name: string
    work_email: string | null
    department: string
    job_title: string
    employment_type: string
    employment_status: string
    hire_date: string
    work_location: string
    reports_to_employee_number: string | null
}

interface EmployeeDirectoryProps {
    employees: Employee[]
}

export default function EmployeeDirectory({
    employees,
}: EmployeeDirectoryProps) {
    const [search, setSearch] = useState('')
    const [department, setDepartment] = useState('all')
    const [status, setStatus] = useState('all')

    const departments = useMemo(
        () => [...new Set(employees.map((employee) => employee.department))].sort(),
        [employees]
    )

    const filteredEmployees = useMemo(() => {
        const term = search.trim().toLowerCase()

        return employees.filter((employee) => {
            const fullName = [
                employee.first_name,
                employee.middle_name,
                employee.last_name,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

            const matchesSearch =
                !term ||
                fullName.includes(term) ||
                employee.employee_number.toLowerCase().includes(term) ||
                (employee.work_email ?? '').toLowerCase().includes(term) ||
                employee.job_title.toLowerCase().includes(term)

            const matchesDepartment =
                department === 'all' || employee.department === department

            const matchesStatus =
                status === 'all' || employee.employment_status === status

            return matchesSearch && matchesDepartment && matchesStatus
        })
    }, [employees, search, department, status])

    function formatStatus(value: string) {
        return value.replaceAll('_', ' ')
    }

    function statusStyle(value: string) {
        switch (value) {
            case 'active':
                return 'bg-green-50 text-green-700'
            case 'on_leave':
                return 'bg-amber-50 text-amber-700'
            case 'suspended':
                return 'bg-red-50 text-red-700'
            case 'separated':
                return 'bg-slate-100 text-slate-600'
            default:
                return 'bg-slate-100 text-slate-600'
        }
    }

    return (
        <div>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Total employee records</p>
                    <p className="mt-3 text-3xl font-bold text-slate-900">
                        {employees.length}
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Active employees</p>
                    <p className="mt-3 text-3xl font-bold text-green-700">
                        {employees.filter((employee) => employee.employment_status === 'active').length}
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Departments represented</p>
                    <p className="mt-3 text-3xl font-bold text-slate-900">
                        {departments.length}
                    </p>
                </div>
            </div>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5 md:p-6">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <h2 className="font-bold text-slate-900">Workforce Directory</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Search and filter authorised employee records.
                            </p>
                        </div>

                        <span className="w-fit rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                            {filteredEmployees.length} of {employees.length} records
                        </span>
                    </div>

                    <div className="mt-5 grid gap-3 md:grid-cols-3">
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search name, number, email or job title..."
                            className="min-w-0 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 md:col-span-1"
                        />

                        <select
                            value={department}
                            onChange={(event) => setDepartment(event.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="all">All departments</option>
                            {departments.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>

                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="all">All employment statuses</option>
                            <option value="active">Active</option>
                            <option value="on_leave">On leave</option>
                            <option value="suspended">Suspended</option>
                            <option value="separated">Separated</option>
                        </select>
                    </div>
                </div>

                {employees.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-2xl text-blue-600">
                            +
                        </div>
                        <h3 className="mt-4 font-semibold text-slate-900">
                            No employee records yet
                        </h3>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                            Your employee database is ready. Employee records will appear
                            here when authorised HR creation workflows are implemented.
                        </p>
                    </div>
                ) : filteredEmployees.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <h3 className="font-semibold text-slate-900">No matching employees</h3>
                        <p className="mt-2 text-sm text-slate-500">
                            Try changing your search or filters.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1050px] text-left">
                            <thead className="bg-slate-50">
                                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    <th className="px-5 py-4">Employee</th>
                                    <th className="px-5 py-4">Department</th>
                                    <th className="px-5 py-4">Job title</th>
                                    <th className="px-5 py-4">Employment type</th>
                                    <th className="px-5 py-4">Hire date</th>
                                    <th className="px-5 py-4">Status</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filteredEmployees.map((employee) => (
                                    <tr key={employee.id} className="hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            <p className="text-sm font-semibold text-slate-800">
                                                {employee.first_name}{' '}
                                                {employee.middle_name ? `${employee.middle_name} ` : ''}
                                                {employee.last_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {employee.employee_number}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {employee.work_email || 'No work email'}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-slate-600">
                                            {employee.department}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-slate-600">
                                            {employee.job_title}
                                        </td>

                                        <td className="px-5 py-4 text-sm capitalize text-slate-600">
                                            {employee.employment_type}
                                        </td>

                                        <td className="px-5 py-4 text-sm text-slate-600">
                                            {employee.hire_date}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(employee.employment_status)}`}>
                                                {formatStatus(employee.employment_status)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <p className="mt-4 text-xs leading-5 text-slate-400">
                Employee information is restricted by WorkSphere database access
                policies. This directory currently supports viewing and filtering;
                record creation and editing will be introduced through controlled
                workflows.
            </p>
        </div>
    )
}

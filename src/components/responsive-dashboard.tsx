
'use client'

import { useState, type ReactNode } from 'react'

interface ResponsiveDashboardProps {
    sidebar: ReactNode
    children: ReactNode
}

export default function ResponsiveDashboard({
    sidebar,
    children,
}: ResponsiveDashboardProps) {
    const [menuOpen, setMenuOpen] = useState(false)

    return (
        <div className="flex min-h-screen bg-[#f5f7fb]">

            {/* Mobile backdrop */}
            {menuOpen && (
                <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMenuOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 md:hidden"
                />
            )}

            {/* Responsive sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[#101b2d] text-white shadow-2xl transition-transform duration-300 ease-in-out md:static md:z-auto md:w-[260px] md:shrink-0 md:translate-x-0 md:shadow-none ${menuOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                {sidebar}
            </aside>

            {/* Main area */}
            <div className="min-w-0 flex-1">

                {/* Mobile menu button */}
                <button
                    type="button"
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="fixed left-4 top-4 z-[60] flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-800 shadow-sm md:hidden"
                >
                    {menuOpen ? '×' : '☰'}
                </button>

                {children}
            </div>
        </div>
    )
}

'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  FileText,
  Inbox,
  BarChart3,
  LogOut,
  Loader2,
  Menu,
  X,
  User,
  Users,
  Settings,
  Zap,
  TrendingUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // New state for sidebar collapse
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Logic to handle login page vs admin pages
  const isLoginPage = pathname === '/admin/login'
  const [isLoadingThis, setIsLoading] = useState(!isLoginPage)

  // 1. Close mobile menu when route changes
  // 2. Logic: Auto-collapse sidebar on specific routes (e.g., Email Designer)
  useEffect(() => {
    setIsMobileMenuOpen(false)

    if (pathname === '/admin/email-templates') {
      setSidebarCollapsed(true)
    }
  }, [pathname])

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/admin/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  useEffect(() => {
    if (isLoginPage) return

    const checkAuth = async () => {
      try {
        const response = await fetch('/api/admin/check-auth', {
          method: 'GET',
          credentials: 'include',
        })

        if (response.ok) {
          setIsAuthenticated(true)
        } else {
          router.push('/admin/login')
        }
      } catch (error) {
        router.push('/admin/login')
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router, isLoginPage])

  if (isLoginPage) return <>{children}</>

  if (isLoadingThis) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-6">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0B1120] shadow-2xl shadow-blue-900/20">
            <Loader2 className="h-10 w-10 animate-spin text-white" />
          </div>
          <p className="animate-pulse text-xs font-bold tracking-[0.2em] text-blue-950 uppercase">
            FitforSale Admin
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return null

  // Navigation Configuration
  const navItems = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Kundenportal', href: '/admin/customers', icon: Users },
    { name: 'Quiz-Verwaltung', href: '/admin/quiz', icon: FileText },
    { name: 'Eingaben', href: '/admin/submissions', icon: Inbox },
    { name: 'Auswertungen', href: '/admin/evaluations', icon: BarChart3 },
    { name: 'Benchmarks', href: '/admin/benchmarks', icon: Zap },
    { name: 'Reporting', href: '/admin/reporting', icon: TrendingUp },
    { name: 'Email Setting', href: '/admin/email-templates', icon: Settings },
  ]

  const settingsItems = [
    { name: 'Einstellungen', href: '/admin/settings', icon: Settings },
  ]

  // --- Sidebar Content Component ---
  // Accepts a prop `collapsed` to render differently based on state
  const SidebarContent = ({ collapsed = false }: { collapsed?: boolean }) => (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-300 relative">

      {/* Toggle Button (Desktop Only) */}
      <div className="hidden md:block absolute -right-3 top-20 z-50">
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#0B1120] text-slate-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all shadow-md"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>
      </div>

      {/* Logo Area */}
      <div className={cn(
        "flex h-20 items-center border-b border-white/5 transition-all duration-300",
        collapsed ? "justify-center px-0" : "px-6"
      )}>
        <Link href="/admin/dashboard" className="flex items-center gap-2 overflow-hidden">
          {collapsed ? (
            // Small Icon for collapsed state
            <div className="h-8 w-8 rounded bg-blue-600 flex items-center justify-center font-bold text-white shrink-0">
              F4S
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-black tracking-tight text-white shadow-lg shadow-blue-950/30">
                F4S
              </div>
              <div className="leading-none">
                <p className="text-base font-extrabold tracking-tight text-white"><span className="text-blue-400">Fit</span>forSale</p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-500">Admin Konsole</p>
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden py-6">
        <div className={cn(
          "mb-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-500 transition-opacity duration-300",
          collapsed ? "opacity-0 h-0 overflow-hidden" : "opacity-100"
        )}>
          Hauptmenü
        </div>

        {/* Main Items */}
        <div className="px-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' && pathname.startsWith(item.href + '/'))
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined} // Tooltip behavior on collapse
                className={cn(
                  "group flex items-center rounded-lg transition-all duration-200",
                  collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className={cn("transition-colors flex-shrink-0",
                  isActive ? "text-white" : "text-slate-500 group-hover:text-white",
                  collapsed ? "h-6 w-6" : "h-5 w-5"
                )} />

                {!collapsed && (
                  <span className="text-sm font-medium whitespace-nowrap animate-in fade-in duration-300">
                    {item.name}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Footer Profile */}
      <div className="border-t border-white/5 bg-[#080c17] p-3">
        {/* Settings Links */}
        <div className="mb-4 space-y-1">
          {settingsItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                className={cn(
                  "group flex items-center rounded-lg transition-all duration-200",
                  collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className={cn("transition-colors flex-shrink-0",
                  isActive ? "text-white" : "text-slate-500 group-hover:text-white",
                  collapsed ? "h-6 w-6" : "h-5 w-5"
                )} />
                {!collapsed && (
                  <span className="text-sm font-medium whitespace-nowrap animate-in fade-in duration-300">
                    {item.name}
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* User Info / Logout */}
        <div className={cn("border-t border-white/5 pt-4", collapsed ? "flex flex-col items-center" : "")}>
          {!collapsed && (
            <div className="flex items-center gap-3 mb-4 px-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/20 ring-1 ring-blue-500/50">
                <User className="h-5 w-5 text-blue-400" />
              </div>
              <div className="overflow-hidden">
                <p className="truncate text-sm font-medium text-white">Administrator</p>
                <p className="truncate text-xs text-slate-500">FitforSale System</p>
              </div>
            </div>
          )}

          <Button
            onClick={handleLogout}
            variant="ghost"
            size={collapsed ? "icon" : "default"}
            className={cn(
              "rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400",
              collapsed ? "w-10 h-10" : "w-full justify-start gap-2"
            )}
            title="Abmelden"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span className="text-sm">Abmelden</span>}
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen w-full bg-slate-50 font-sans">

      {/* --- DESKTOP SIDEBAR --- */}
      {/* We change width class based on state */}
      <aside className={cn(
        "hidden fixed inset-y-0 z-50 md:flex flex-col shadow-2xl transition-all duration-300 ease-in-out",
        sidebarCollapsed ? "w-20" : "w-64"
      )}>
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      {/* --- MOBILE LAYOUT --- */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu className="h-6 w-6 text-slate-700" />
          </Button>
          <span className="font-bold text-blue-950">FitforSale Admin</span>
        </div>
        <div className="h-8 w-8 rounded-full bg-blue-950 flex items-center justify-center">
          <span className="text-xs text-white font-bold">A</span>
        </div>
      </div>

      {/* Mobile Sidebar (Slide-over) - Always expanded content */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-blue-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#0B1120] shadow-2xl animate-in slide-in-from-left duration-300">
            <div className="absolute top-4 right-4 z-50">
              <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-6 w-6" />
              </Button>
            </div>
            {/* Mobile always uses expanded content */}
            <SidebarContent collapsed={false} />
          </div>
        </div>
      )}

      {/* --- MAIN CONTENT --- */}
      {/* Adjust left padding based on sidebar state */}
      <main className={cn(
        "flex-1 transition-all duration-300 ease-in-out min-h-screen flex flex-col",
        sidebarCollapsed ? "md:pl-20" : "md:pl-64"
      )}>
        {/* Desktop Header */}
        <header className="hidden md:flex sticky top-0 z-30 h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-8 backdrop-blur-md">
          <div>
            <h1 className="text-xl font-bold text-slate-800 capitalize tracking-tight">
              {navItems.find(i => pathname === i.href || (i.href !== '/admin/dashboard' && pathname.startsWith(i.href + '/')))?.name
                || navItems.find(i => i.href === pathname)?.name
                || 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              v1.0.0
            </span>
          </div>
        </header>

        {/* Page Content */}
        {/* Removed padding on the page wrapper itself to allow full-bleed designs (like the email editor) to work better */}
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 animate-in fade-in slide-in-from-bottom-2 duration-500 px-4 py-6 sm:px-8 lg:px-12">
          <div className="w-full min-w-0 rounded-2xl border border-slate-200/80 bg-white/75 p-4 shadow-sm backdrop-blur-sm sm:p-6 lg:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}

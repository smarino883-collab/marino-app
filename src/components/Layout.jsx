import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Home,
  Calendar,
  FileText,
  LogOut,
  Building2,
  Wrench,
  Users,
  ClipboardList,
  Menu,
  X,
  Shield,
  Settings,
  Bell,
} from 'lucide-react'
import { useState } from 'react'
import PushPrompt from './PushPrompt'
import InstallPrompt from './InstallPrompt'

export default function Layout() {
  const { profile, condominio, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const isAdmin = profile && profile.type === 'admin'
  const isFornitore = profile && profile.type === 'fornitore'
  const isCondomino = profile && profile.type === 'condomino'

  const navItems = []

  if (isCondomino) {
    navItems.push(
      { to: '/app', icon: Home, label: 'Home', iconBg: 'bg-teal-100 text-teal-700' },
      { to: '/app/calendario', icon: Calendar, label: 'Calendario', iconBg: 'bg-cyan-100 text-cyan-700' },
      { to: '/app/documenti', icon: FileText, label: 'Documenti', iconBg: 'bg-blue-100 text-blue-700' },
      {
        to: '/app/convocazioni',
        icon: ClipboardList,
        label: 'Convocazioni',
        iconBg: 'bg-violet-100 text-violet-700',
      },
      { to: '/app/interventi', icon: Wrench, label: 'Interventi', iconBg: 'bg-amber-100 text-amber-700' }
    )
  }

  if (isFornitore) {
    navItems.push(
      { to: '/fornitore', icon: Home, label: 'Dashboard', iconBg: 'bg-teal-100 text-teal-700' },
      {
        to: '/fornitore/interventi',
        icon: Wrench,
        label: 'Interventi',
        iconBg: 'bg-amber-100 text-amber-700',
      },
      { to: '/fornitore/profilo', icon: Users, label: 'Profilo', iconBg: 'bg-indigo-100 text-indigo-700' }
    )
  }

  if (isAdmin) {
    navItems.push(
      { to: '/admin', icon: Home, label: 'Dashboard', iconBg: 'bg-teal-100 text-teal-700' },
      {
        to: '/admin/condomini',
        icon: Building2,
        label: 'Condomini',
        iconBg: 'bg-sky-100 text-sky-700',
      },
      {
        to: '/admin/interventi',
        icon: Wrench,
        label: 'Interventi',
        iconBg: 'bg-amber-100 text-amber-700',
      },
      { to: '/admin/fornitori', icon: Users, label: 'Fornitori', iconBg: 'bg-indigo-100 text-indigo-700' },
      {
        to: '/admin/documenti',
        icon: FileText,
        label: 'Documenti',
        iconBg: 'bg-blue-100 text-blue-700',
      },
      {
        to: '/admin/convocazioni',
        icon: ClipboardList,
        label: 'Convocazioni',
        iconBg: 'bg-violet-100 text-violet-700',
      },
      {
        to: '/admin/impostazioni',
        icon: Settings,
        label: 'Impostazioni',
        iconBg: 'bg-slate-100 text-slate-600',
      },
      { to: '/admin/avvisi', icon: Bell, label: 'Avvisi', iconBg: 'bg-rose-100 text-rose-600' }
    )
  }

  let subtitle = ''
  if (isCondomino) subtitle = (condominio && condominio.nome) || ''
  else if (isFornitore) subtitle = (profile && (profile.ragione_sociale || profile.nome)) || ''
  else if (isAdmin) subtitle = 'Pannello Amministratore'

  function NavItem({ item, onClick }) {
    return (
      <NavLink
        to={item.to}
        end={item.to === '/app' || item.to === '/admin' || item.to === '/fornitore'}
        onClick={onClick}
        className={({ isActive }) =>
          'flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition ' +
          (isActive ? 'bg-teal-50 text-teal-800 shadow-sm' : 'text-slate-600 hover:bg-slate-50')
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ' +
                (isActive ? 'bg-teal-600 text-white' : item.iconBg)
              }
            >
              <item.icon size={18} />
            </span>
            {item.label}
          </>
        )}
      </NavLink>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-[#1e3a5f] text-white shadow-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="Logo"
              style={{
                height: '40px',
                width: 'auto',
                maxWidth: '140px',
                objectFit: 'contain',
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                padding: '4px',
                display: 'block',
                flexShrink: 0,
              }}
            />
            <div className="min-w-0">
              <div className="font-semibold text-sm leading-tight truncate">
                marinoamministrazioni.it
              </div>
              <div className="text-xs text-slate-300 truncate">{subtitle}</div>
            </div>
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg hover:bg-white/10"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden md:flex items-center gap-2 text-sm text-slate-300 hover:text-white transition"
          >
            <LogOut size={16} />
            Esci
          </button>
        </div>
      </header>

      <div className="flex flex-1 max-w-6xl mx-auto w-full">
        <aside className="hidden md:block w-60 bg-white border-r border-slate-200 p-3 shrink-0">
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
            <a
              href="https://smarino.jimdofree.com/privacy/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50"
            >
              <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 text-slate-500">
                <Shield size={18} />
              </span>
              Privacy
            </a>
          </nav>
        </aside>

        {menuOpen ? (
          <div
            className="md:hidden fixed inset-0 z-50 bg-black/40"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="absolute left-0 top-0 bottom-0 w-72 bg-white p-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 px-1">
                Menu
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <NavItem key={item.to} item={item} onClick={() => setMenuOpen(false)} />
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium text-red-600 w-full mt-4 hover:bg-red-50"
                >
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-red-50 text-red-600">
                    <LogOut size={18} />
                  </span>
                  Esci
                </button>
              </nav>
            </div>
          </div>
        ) : null}

        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
      <PushPrompt />
      <InstallPrompt />
    </div>
  )
}
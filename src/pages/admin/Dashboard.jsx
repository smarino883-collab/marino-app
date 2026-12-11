import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  Building2,
  Wrench,
  Users,
  ClipboardList,
  Bell,
  FileText,
  LayoutDashboard,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'

export default function AdminDashboard() {
  const [condomini, setCondomini] = useState(0)
  const [interventi, setInterventi] = useState(0)
  const [fornitori, setFornitori] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [c, i, f] = await Promise.all([
        supabase.from('condomini').select('id', { count: 'exact', head: true }),
        supabase
          .from('interventi')
          .select('id', { count: 'exact', head: true })
          .in('stato', ['da_aprire', 'aperto', 'in_corso']),
        supabase.from('fornitori').select('id', { count: 'exact', head: true }).eq('attivo', true),
      ])
      setCondomini(c.count || 0)
      setInterventi(i.count || 0)
      setFornitori(f.count || 0)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return <div className="text-center py-8 text-slate-400">Caricamento...</div>
  }

  const cards = [
    {
      to: '/admin/condomini',
      value: condomini,
      label: 'Condomini',
      icon: Building2,
      iconBg: 'bg-sky-100 text-sky-700',
    },
    {
      to: '/admin/interventi',
      value: interventi,
      label: 'Interventi attivi',
      icon: Wrench,
      iconBg: 'bg-amber-100 text-amber-700',
    },
    {
      to: '/admin/fornitori',
      value: fornitori,
      label: 'Fornitori',
      icon: Users,
      iconBg: 'bg-indigo-100 text-indigo-700',
    },
  ]

  const azioni = [
    { to: '/admin/condomini', label: 'Nuovo condominio', primary: true, icon: Building2 },
    { to: '/admin/interventi', label: 'Interventi', icon: Wrench },
    { to: '/admin/fornitori', label: 'Fornitori', icon: Users },
    { to: '/admin/convocazioni', label: 'Convocazioni', icon: ClipboardList },
    { to: '/admin/documenti', label: 'Documenti', icon: FileText },
    { to: '/admin/avvisi', label: 'Avvisi', icon: Bell },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard Amministratore"
        subtitle="Riepilogo e accesso rapido alle sezioni"
        color="teal"
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-teal-100 transition"
          >
            <div
              className={
                'w-11 h-11 rounded-xl flex items-center justify-center mb-3 ' + c.iconBg
              }
            >
              <c.icon size={22} />
            </div>
            <div className="text-2xl font-bold text-slate-800">{c.value}</div>
            <div className="text-sm text-slate-500 mt-0.5">{c.label}</div>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <h2 className="font-semibold text-slate-800 mb-3">Azioni rapide</h2>
        <div className="flex flex-wrap gap-2">
          {azioni.map((a) => (
            <Link
              key={a.to + a.label}
              to={a.to}
              className={
                'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition ' +
                (a.primary
                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-100')
              }
            >
              <a.icon size={16} />
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
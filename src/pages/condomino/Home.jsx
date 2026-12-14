import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import {
  Calendar,
  FileText,
  ClipboardList,
  ExternalLink,
  Wrench,
  User,
  CalendarClock,
  Globe,
  Send,
  Bell,
  Building2,
  MapPin,
  Phone,
  ChevronDown,
  ChevronUp,
  Copy,
} from 'lucide-react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'

const QUICK = [
  {
    to: '/app/documenti',
    label: 'Documenti',
    icon: FileText,
    bg: 'bg-blue-50',
    iconBg: 'bg-blue-100 text-blue-700',
    text: 'text-blue-800',
  },
  {
    to: '/app/convocazioni',
    label: 'Convocazioni',
    icon: ClipboardList,
    bg: 'bg-violet-50',
    iconBg: 'bg-violet-100 text-violet-700',
    text: 'text-violet-800',
  },
  {
    to: '/app/calendario',
    label: 'Calendario',
    icon: Calendar,
    bg: 'bg-teal-50',
    iconBg: 'bg-teal-100 text-teal-700',
    text: 'text-teal-800',
  },
  {
    to: '/app/interventi',
    label: 'Interventi',
    icon: Wrench,
    bg: 'bg-amber-50',
    iconBg: 'bg-amber-100 text-amber-700',
    text: 'text-amber-800',
  },
]

const SERVIZI = [
  {
    href: 'https://smarino.jimdofree.com/richieste/',
    label: 'Richieste',
    icon: Send,
    iconBg: 'bg-sky-100 text-sky-700',
  },
  {
    href: 'https://smarino.jimdofree.com/segnala-un-guasto/',
    label: 'Segnala un guasto',
    icon: Wrench,
    iconBg: 'bg-orange-100 text-orange-700',
  },
  {
    href: 'https://smarino.jimdofree.com/anagrafica/',
    label: 'Aggiorna anagrafica',
    icon: User,
    iconBg: 'bg-violet-100 text-violet-700',
  },
  {
    href: 'https://superagenda.online/marinoamministrazioni',
    label: 'Prendi un appuntamento',
    icon: CalendarClock,
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    href: 'https://www.marinoamministrazioni.it',
    label: 'Sito web',
    icon: Globe,
    iconBg: 'bg-slate-100 text-slate-700',
  },
]

export default function Home() {
  const { condominio } = useAuth()
  const [notizie, setNotizie] = useState([])
  const [loadingNotizie, setLoadingNotizie] = useState(true)
  const [numeriAperti, setNumeriAperti] = useState(false)
  const [copied, setCopied] = useState(null)

  useEffect(() => {
    if (!condominio) return
    loadNotizie()
  }, [condominio])

  async function loadNotizie() {
    setLoadingNotizie(true)
    const { data } = await supabase
      .from('notizie')
      .select('*')
      .eq('condominio_id', condominio.id)
      .order('published_at', { ascending: false })
      .limit(15)
    setNotizie(data || [])
    setLoadingNotizie(false)
  }

  function copia(testo, id) {
    navigator.clipboard.writeText(testo)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  const indirizzoLine = [
    condominio && condominio.indirizzo,
    condominio && condominio.cap,
    condominio && condominio.citta,
  ]
    .filter(Boolean)
    .join(' · ')

  const numeriUtili = Array.isArray(condominio?.numeri_utili)
    ? condominio.numeri_utili.filter((n) => n.descrizione || n.numero)
    : []

  return (
    <div className="space-y-6 pb-4">
      {/* Intestazione condominio */}
      <div className="rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 text-white p-5 shadow-md">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Building2 size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-teal-100 uppercase tracking-wide font-medium">Il tuo condominio</p>
            <h1 className="text-xl font-bold leading-tight mt-0.5">
              {condominio && condominio.nome}
            </h1>
            {indirizzoLine ? (
              <p className="text-sm text-teal-50 mt-1.5 flex items-start gap-1.5">
                <MapPin size={14} className="mt-0.5 shrink-0 opacity-80" />
                <span>{indirizzoLine}</span>
              </p>
            ) : null}
            {condominio && condominio.codice_fiscale ? (
              <p className="text-xs text-teal-100 mt-2 bg-white/10 inline-block px-2.5 py-1 rounded-lg">
                C.F. {condominio.codice_fiscale}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* IBAN sempre visibile */}
      {(condominio?.iban_1 || condominio?.iban_2) && (
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
            IBAN per pagamenti
          </h2>
          <div className="space-y-2">
            {condominio.iban_1 && (
              <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                <span className="text-xs text-slate-500 w-12 shrink-0">IBAN 1</span>
                <code className="font-mono text-sm flex-1 break-all">{condominio.iban_1}</code>
                <button
                  type="button"
                  onClick={() => copia(condominio.iban_1, 'iban1')}
                  className="p-1.5 hover:bg-slate-200 rounded-lg shrink-0"
                >
                  {copied === 'iban1' ? <span className="text-green-600 text-xs">OK</span> : <Copy size={14} />}
                </button>
              </div>
            )}
            {condominio.iban_2 && (
              <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                <span className="text-xs text-slate-500 w-12 shrink-0">IBAN 2</span>
                <code className="font-mono text-sm flex-1 break-all">{condominio.iban_2}</code>
                <button
                  type="button"
                  onClick={() => copia(condominio.iban_2, 'iban2')}
                  className="p-1.5 hover:bg-slate-200 rounded-lg shrink-0"
                >
                  {copied === 'iban2' ? <span className="text-green-600 text-xs">OK</span> : <Copy size={14} />}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Numeri utili (cliccabile) */}
      {numeriUtili.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setNumeriAperti(!numeriAperti)}
            className="w-full flex items-center justify-between p-4 text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Phone size={18} />
              </div>
              <span className="font-medium text-slate-800">Numeri utili</span>
            </div>
            {numeriAperti ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>
          {numeriAperti && (
            <div className="px-4 pb-4 space-y-2 border-t border-slate-100">
              {numeriUtili.map((n, i) => (
                <a
                  key={i}
                  href={n.numero ? `tel:${n.numero.replace(/\s/g, '')}` : undefined}
                  className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-800">{n.descrizione || 'Numero'}</div>
                    <div className="text-sm text-teal-600 font-mono">{n.numero}</div>
                  </div>
                  {n.numero && (
                    <Phone size={16} className="text-teal-600" />
                  )}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Azioni rapide */}
      <div>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
          Sezioni app
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {QUICK.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-start gap-3 p-4 rounded-2xl ${item.bg} ${item.text} border border-transparent hover:shadow-sm transition`}
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                <item.icon size={22} />
              </div>
              <span className="text-sm font-semibold">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Avvisi */}
      <div>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 inline-flex items-center justify-center">
            <Bell size={14} />
          </span>
          Avvisi
        </h2>
        {loadingNotizie ? (
          <div className="text-sm text-slate-400 py-4 text-center">Caricamento...</div>
        ) : notizie.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-400 text-sm border border-slate-100">
            <Bell className="mx-auto mb-2 opacity-30" size={28} />
            <p>Nessun avviso al momento</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notizie.map((n) => (
              <div
                key={n.id}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm"
              >
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                    <Bell size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-800">{n.titolo}</h3>
                    {n.contenuto ? (
                      <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{n.contenuto}</p>
                    ) : null}
                    <p className="text-xs text-slate-400 mt-2">
                      {n.published_at
                        ? format(new Date(n.published_at), 'd MMM yyyy HH:mm', { locale: it })
                        : n.created_at
                          ? format(new Date(n.created_at), 'd MMM yyyy HH:mm', { locale: it })
                          : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Servizi esterni */}
      <div>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
          Servizi online
        </h2>
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden shadow-sm">
          {SERVIZI.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 hover:bg-slate-50 transition"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.iconBg}`}>
                <s.icon size={18} />
              </div>
              <span className="text-sm font-medium text-slate-800 flex-1">{s.label}</span>
              <ExternalLink size={14} className="text-slate-300" />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
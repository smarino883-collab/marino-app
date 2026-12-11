import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Settings, Mail, Save, Bell, Smartphone } from 'lucide-react'
import PageHeader from '../../components/PageHeader'

export default function AdminImpostazioni() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'admin_notify_email')
      .maybeSingle()
    setEmail((data && data.value) || '')
    setLoading(false)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    const { error } = await supabase.from('app_settings').upsert({
      key: 'admin_notify_email',
      value: email.trim(),
      updated_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) {
      setMsg('Errore: ' + error.message)
    } else {
      setMsg('Email di notifica salvata')
    }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <PageHeader
        icon={Settings}
        title="Impostazioni"
        subtitle="Notifiche email e stato dei canali"
        color="slate"
      />

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2 text-slate-800 font-medium">
          <span className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
            <Mail size={18} />
          </span>
          Email notifiche amministratore
        </div>
        <p className="text-sm text-slate-500">
          Riceverai una email quando arriva una nuova segnalazione dai condomini. L’invio
          effettivo richiede la Edge Function e un provider email (es. Resend) attivi.
        </p>

        {loading ? (
          <div className="text-sm text-slate-400">Caricamento...</div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="es. info@marinoamministrazioni.it"
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 w-full bg-teal-600 text-white py-2.5 rounded-xl font-medium hover:bg-teal-700 disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? 'Salvataggio...' : 'Salva email'}
            </button>
            {msg ? (
              <div
                className={
                  'text-sm px-3 py-2 rounded-lg ' +
                  (msg.startsWith('Errore')
                    ? 'bg-red-50 text-red-700'
                    : 'bg-green-50 text-green-700')
                }
              >
                {msg}
              </div>
            ) : null}
          </form>
        )}
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-medium text-amber-900">
          <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Smartphone size={18} />
          </span>
          Notifiche sul cellulare
        </div>
        <p className="text-sm text-amber-900/80">
          <strong>Push web:</strong> se hai configurato VAPID e la Edge Function, le
          notifiche possono arrivare sul telefono quando l’app è installata / il browser le
          consente.
        </p>
        <ul className="text-sm text-amber-900/80 list-disc pl-5 space-y-1">
          <li>Novità visibili <strong>dentro l’app</strong> quando l’utente la apre</li>
          <li>Email in coda (admin), se provider e function sono configurati</li>
          <li>Push web, se VAPID + service worker + consenso utente sono ok</li>
        </ul>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center gap-2 font-medium text-slate-800 mb-3">
          <span className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
            <Bell size={18} />
          </span>
          Riepilogo canali
        </div>
        <table className="w-full text-sm">
          <tbody className="text-slate-600">
            <tr className="border-b border-slate-50">
              <td className="py-2">In app</td>
              <td className="py-2 text-right text-green-700 font-medium">Attivo</td>
            </tr>
            <tr className="border-b border-slate-50">
              <td className="py-2">Email</td>
              <td className="py-2 text-right text-amber-700 font-medium">Coda pronta*</td>
            </tr>
            <tr>
              <td className="py-2">Push cellulare</td>
              <td className="py-2 text-right text-green-700 font-medium">Configurabile*</td>
            </tr>
          </tbody>
        </table>
        <p className="text-xs text-slate-400 mt-3">
          * Email e push partono solo se provider / VAPID / Edge Function sono collegati.
        </p>
      </div>
    </div>
  )
}
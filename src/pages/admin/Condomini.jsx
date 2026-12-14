import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  Building2,
  Plus,
  X,
  Copy,
  Check,
  Key,
  Users,
  Ban,
  RotateCcw,
  Trash2,
  Pencil,
  FileText,
  Download,
  Phone,
} from 'lucide-react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import PageHeader from '../../components/PageHeader'

function generaCodice() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

const emptyForm = {
  nome: '',
  indirizzo: '',
  citta: '',
  cap: '',
  codice_fiscale: '',
  codice_accesso: '',
  iban_1: '',
  iban_2: '',
  privacy_file: null,
  numeri_utili: [
    { descrizione: '', numero: '' },
    { descrizione: '', numero: '' },
    { descrizione: '', numero: '' },
    { descrizione: '', numero: '' },
    { descrizione: '', numero: '' },
  ],
}

export default function AdminCondomini() {
  const [lista, setLista] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [copied, setCopied] = useState(null)
  const [contattiOpen, setContattiOpen] = useState(null)
  const [contatti, setContatti] = useState([])
  const [loadingContatti, setLoadingContatti] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({ ...emptyForm, codice_accesso: generaCodice() })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('condomini').select('*').order('nome')
    setLista(data || [])
    setLoading(false)
  }

  async function loadContatti(condoId) {
    setContattiOpen(condoId)
    setLoadingContatti(true)
    const { data } = await supabase
      .from('condomini_contatti')
      .select('*')
      .eq('condominio_id', condoId)
      .order('created_at', { ascending: false })
    setContatti(data || [])
    setLoadingContatti(false)
  }

  async function revocaContatto(id) {
    if (!confirm("Revocare l'accesso a questo condomino?")) return
    await supabase
      .from('condomini_contatti')
      .update({ attivo: false, revocato_at: new Date().toISOString() })
      .eq('id', id)
    if (contattiOpen) loadContatti(contattiOpen)
  }

  async function ripristinaContatto(id) {
    await supabase
      .from('condomini_contatti')
      .update({ attivo: true, revocato_at: null, note_revoca: null })
      .eq('id', id)
    if (contattiOpen) loadContatti(contattiOpen)
  }

  function openCreate() {
    setEditId(null)
    setForm({ ...emptyForm, codice_accesso: generaCodice() })
    setShowForm(true)
  }

  function openEdit(c) {
    setEditId(c.id)
    const numeri = Array.isArray(c.numeri_utili) && c.numeri_utili.length > 0
      ? c.numeri_utili
      : [
          { descrizione: '', numero: '' },
          { descrizione: '', numero: '' },
          { descrizione: '', numero: '' },
          { descrizione: '', numero: '' },
          { descrizione: '', numero: '' },
        ]
    setForm({
      nome: c.nome || '',
      indirizzo: c.indirizzo || '',
      citta: c.citta || '',
      cap: c.cap || '',
      codice_fiscale: c.codice_fiscale || '',
      codice_accesso: c.codice_accesso || generaCodice(),
      iban_1: c.iban_1 || '',
      iban_2: c.iban_2 || '',
      privacy_file: null,
      numeri_utili: numeri,
    })
    setShowForm(true)
  }

  function updateNumero(index, field, value) {
    const nuovi = [...form.numeri_utili]
    nuovi[index] = { ...nuovi[index], [field]: value }
    setForm({ ...form, numeri_utili: nuovi })
  }

  function aggiungiNumero() {
    setForm({
      ...form,
      numeri_utili: [...form.numeri_utili, { descrizione: '', numero: '' }],
    })
  }

  function rimuoviNumero(index) {
    const nuovi = form.numeri_utili.filter((_, i) => i !== index)
    setForm({ ...form, numeri_utili: nuovi })
  }

  async function handleSave(e) {
    e.preventDefault()
    setUploading(true)

    let privacy_file_path = editId
      ? lista.find((x) => x.id === editId)?.privacy_file_path || null
      : null
    let privacy_file_nome = editId
      ? lista.find((x) => x.id === editId)?.privacy_file_nome || null
      : null

    if (form.privacy_file) {
      const ext = form.privacy_file.name.split('.').pop() || 'pdf'
      const path = `privacy/${editId || 'new'}_${Date.now()}.${ext}`
      const { error: upErr } = await supabase.storage
        .from('documenti')
        .upload(path, form.privacy_file, { upsert: true })
      if (upErr) {
        alert('Errore upload privacy: ' + upErr.message)
        setUploading(false)
        return
      }
      privacy_file_path = path
      privacy_file_nome = form.privacy_file.name
    }

    const numeriPuliti = form.numeri_utili.filter(
      (n) => n.descrizione.trim() || n.numero.trim()
    )

    const payload = {
      nome: form.nome,
      indirizzo: form.indirizzo || null,
      citta: form.citta || null,
      cap: form.cap || null,
      codice_fiscale: form.codice_fiscale || null,
      codice_accesso: form.codice_accesso,
      iban_1: form.iban_1 || null,
      iban_2: form.iban_2 || null,
      privacy_file_path,
      privacy_file_nome,
      numeri_utili: numeriPuliti,
    }

    if (editId) {
      const { error } = await supabase.from('condomini').update(payload).eq('id', editId)
      if (error) {
        alert('Errore: ' + error.message)
        setUploading(false)
        return
      }
    } else {
      const { error } = await supabase.from('condomini').insert(payload)
      if (error) {
        alert('Errore: ' + error.message)
        setUploading(false)
        return
      }
    }

    setUploading(false)
    setShowForm(false)
    setEditId(null)
    setForm({ ...emptyForm, codice_accesso: generaCodice() })
    load()
  }

  async function toggleAttivo(id, attuale) {
    await supabase.from('condomini').update({ attivo: !attuale }).eq('id', id)
    load()
  }

  async function resetCodice(id) {
    if (!confirm('Generare un nuovo codice? Il precedente non sara piu valido.')) return
    const nuovo = generaCodice()
    await supabase.from('condomini').update({ codice_accesso: nuovo }).eq('id', id)
    load()
  }

  async function handleDelete(id, nome) {
    if (
      !confirm(
        'Eliminare definitivamente il condominio "' +
          (nome || '') +
          '"?\nVerranno eliminati anche documenti, avvisi e dati collegati. Non si puo annullare.'
      )
    ) {
      return
    }
    const { error } = await supabase.from('condomini').delete().eq('id', id)
    if (error) {
      alert(
        'Errore eliminazione: ' +
          error.message +
          '\n(Se ci sono dati collegati, prova a eliminare prima interventi/documenti o disattiva il condominio.)'
      )
      return
    }
    load()
  }

  function copia(codice, id) {
    navigator.clipboard.writeText(codice)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  async function downloadPrivacy(c) {
    if (!c.privacy_file_path) return
    const { data, error } = await supabase.storage.from('documenti').download(c.privacy_file_path)
    if (error) {
      alert(error.message)
      return
    }
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = c.privacy_file_nome || 'privacy.pdf'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Building2}
        title="Condomini"
        subtitle="Gestisci accessi, codici e anagrafiche"
        color="sky"
        action={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-teal-700"
          >
            <Plus size={16} /> Nuovo
          </button>
        }
      />

      {showForm ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">
                {editId ? 'Modifica condominio' : 'Nuovo condominio'}
              </h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nome *</label>
                <input
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Es. Condominio Via Roma 12"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Indirizzo</label>
                <input
                  value={form.indirizzo}
                  onChange={(e) => setForm({ ...form, indirizzo: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Citta</label>
                  <input
                    value={form.citta}
                    onChange={(e) => setForm({ ...form, citta: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">CAP</label>
                  <input
                    value={form.cap}
                    onChange={(e) => setForm({ ...form, cap: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Codice fiscale condominio</label>
                <input
                  value={form.codice_fiscale}
                  onChange={(e) => setForm({ ...form, codice_fiscale: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">IBAN 1</label>
                <input
                  value={form.iban_1}
                  onChange={(e) => setForm({ ...form, iban_1: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                  placeholder="IT00X0000000000000000000000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">IBAN 2</label>
                <input
                  value={form.iban_2}
                  onChange={(e) => setForm({ ...form, iban_2: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                  placeholder="IT00X0000000000000000000000"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Numeri utili</label>
                <div className="space-y-2">
                  {form.numeri_utili.map((n, i) => (
                    <div key={i} className="flex gap-2 items-start">
                      <input
                        value={n.descrizione}
                        onChange={(e) => updateNumero(i, 'descrizione', e.target.value)}
                        placeholder="Descrizione (es. Portineria)"
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <input
                        value={n.numero}
                        onChange={(e) => updateNumero(i, 'numero', e.target.value)}
                        placeholder="Numero"
                        className="w-32 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      {form.numeri_utili.length > 1 && (
                        <button
                          type="button"
                          onClick={() => rimuoviNumero(i)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={aggiungiNumero}
                  className="mt-2 text-xs text-teal-700 hover:underline"
                >
                  + Aggiungi numero
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Informativa privacy (PDF)</label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      privacy_file: e.target.files && e.target.files[0] ? e.target.files[0] : null,
                    })
                  }
                />
                {form.privacy_file ? (
                  <p className="text-xs text-slate-500 mt-1">{form.privacy_file.name}</p>
                ) : editId && lista.find((x) => x.id === editId)?.privacy_file_nome ? (
                  <p className="text-xs text-slate-500 mt-1">
                    File attuale: {lista.find((x) => x.id === editId).privacy_file_nome}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Codice di accesso *</label>
                <div className="flex gap-2">
                  <input
                    required
                    value={form.codice_accesso}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        codice_accesso: e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, '')
                          .slice(0, 10),
                      })
                    }
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 font-mono tracking-widest text-center"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, codice_accesso: generaCodice() })}
                    className="px-3 py-2 bg-slate-100 rounded-xl text-sm hover:bg-slate-200"
                  >
                    Genera
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-teal-600 text-white py-3 rounded-xl font-medium hover:bg-teal-700 disabled:opacity-60"
              >
                {uploading ? 'Salvataggio...' : editId ? 'Salva modifiche' : 'Crea condominio'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {contattiOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Users size={18} />
                </span>
                Condomini registrati
              </h2>
              <button type="button" onClick={() => setContattiOpen(null)}>
                <X size={20} />
              </button>
            </div>
            {loadingContatti ? (
              <div className="text-center py-6 text-slate-400 text-sm">Caricamento...</div>
            ) : contatti.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">Nessun contatto salvato.</div>
            ) : (
              <div className="space-y-2">
                {contatti.map((c) => (
                  <div
                    key={c.id}
                    className={
                      'rounded-xl border p-3 ' +
                      (c.attivo === false
                        ? 'bg-red-50 border-red-100'
                        : 'bg-slate-50 border-slate-100')
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium text-sm text-slate-800">
                          {c.nome || 'Senza nome'}
                          {c.unita ? ' · ' + c.unita : ''}
                        </div>
                        <div className="text-xs text-slate-500">{c.email || 'Nessuna email'}</div>
                      </div>
                      <span
                        className={
                          'text-xs px-2 py-0.5 rounded-full shrink-0 ' +
                          (c.attivo === false
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-100 text-green-700')
                        }
                      >
                        {c.attivo === false ? 'Revocato' : 'Attivo'}
                      </span>
                    </div>
                    <div className="mt-2">
                      {c.attivo === false ? (
                        <button
                          type="button"
                          onClick={() => ripristinaContatto(c.id)}
                          className="flex items-center gap-1 text-xs px-3 py-1.5 bg-white border rounded-lg"
                        >
                          <RotateCcw size={12} /> Ripristina
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => revocaContatto(c.id)}
                          className="flex items-center gap-1 text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg"
                        >
                          <Ban size={12} /> Revoca
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-8 text-slate-400">Caricamento...</div>
      ) : lista.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-100">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-3">
            <Building2 size={24} />
          </div>
          <p>Nessun condominio. Creane uno per iniziare.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Building2 size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium text-slate-800">{c.nome}</h3>
                    <p className="text-sm text-slate-500">
                      {c.indirizzo}
                      {c.citta ? ', ' + c.citta : ''}
                    </p>
                    {(c.iban_1 || c.iban_2) && (
                      <p className="text-xs text-slate-600 mt-1">
                        {c.iban_1 && <span>IBAN 1: {c.iban_1}</span>}
                        {c.iban_1 && c.iban_2 && ' · '}
                        {c.iban_2 && <span>IBAN 2: {c.iban_2}</span>}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={
                    'text-xs px-2 py-0.5 rounded-full shrink-0 ' +
                    (c.attivo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500')
                  }
                >
                  {c.attivo ? 'Attivo' : 'Disattivo'}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                <Key size={14} className="text-slate-400" />
                <code className="font-mono text-sm tracking-widest flex-1">{c.codice_accesso}</code>
                <button
                  type="button"
                  onClick={() => copia(c.codice_accesso, c.id)}
                  className="p-1 hover:bg-slate-200 rounded"
                >
                  {copied === c.id ? (
                    <Check size={14} className="text-green-600" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>

              {Array.isArray(c.numeri_utili) && c.numeri_utili.length > 0 && (
                <div className="mt-3 text-xs text-slate-600">
                  <div className="font-medium flex items-center gap-1 mb-1">
                    <Phone size={12} /> Numeri utili
                  </div>
                  {c.numeri_utili.map((n, i) => (
                    <div key={i}>
                      {n.descrizione && <span>{n.descrizione}: </span>}
                      {n.numero}
                    </div>
                  ))}
                </div>
              )}

              {c.privacy_file_path && (
                <button
                  type="button"
                  onClick={() => downloadPrivacy(c)}
                  className="mt-2 flex items-center gap-1 text-xs text-teal-700 hover:underline"
                >
                  <FileText size={12} /> Scarica informativa privacy
                </button>
              )}

              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                >
                  <Pencil size={12} /> Modifica
                </button>
                <button
                  type="button"
                  onClick={() => loadContatti(c.id)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100"
                >
                  <Users size={12} /> Contatti
                </button>
                <button
                  type="button"
                  onClick={() => resetCodice(c.id)}
                  className="text-xs px-3 py-1.5 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Nuovo codice
                </button>
                <button
                  type="button"
                  onClick={() => toggleAttivo(c.id, c.attivo)}
                  className="text-xs px-3 py-1.5 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  {c.attivo ? 'Disattiva' : 'Attiva'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id, c.nome)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100"
                >
                  <Trash2 size={12} /> Elimina
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
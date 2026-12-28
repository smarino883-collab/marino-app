import { useEffect, useState, useMemo } from 'react'
import { supabase } from '../../lib/supabase'
import {
  Wrench,
  Plus,
  X,
  Trash2,
  Download,
  Image,
  CheckCircle,
  MessageSquare,
  MapPin,
  Building2,
} from 'lucide-react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import PageHeader from '../../components/PageHeader'

const STATI = {
  da_aprire: { label: 'Da aprire', color: 'bg-slate-100 text-slate-700' },
  aperto: { label: 'Aperto', color: 'bg-blue-100 text-blue-700' },
  in_corso: { label: 'In corso', color: 'bg-amber-100 text-amber-700' },
  completato: { label: 'Completato', color: 'bg-green-100 text-green-700' },
  chiuso: { label: 'Chiuso', color: 'bg-slate-100 text-slate-500' },
}
const INP =
  'w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500'
const SEL = 'border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white'

export default function AdminInterventi() {
  const [interventi, setInterventi] = useState([])
  const [fornitori, setFornitori] = useState([])
  const [condomini, setCondomini] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState(null)
  const [fotoUrls, setFotoUrls] = useState({})
  const [filtroStato, setFiltroStato] = useState('tutti')
  const [filtroCondominio, setFiltroCondominio] = useState('tutti')
  const [ordineData, setOrdineData] = useState('desc')
  const [notaAdmin, setNotaAdmin] = useState('')
  const [savingNota, setSavingNota] = useState(false)
  const [form, setForm] = useState({
    titolo: '',
    descrizione: '',
    condominio_id: '',
    fornitore_id: '',
    file: null,
  })

  useEffect(() => {
    loadAll()
  }, [])

  useEffect(() => {
    if (detail && detail.foto_paths && detail.foto_paths.length) {
      loadFotoUrls(detail.foto_paths)
    } else {
      setFotoUrls({})
    }
  }, [detail && detail.id, detail && detail.foto_paths])

  async function loadAll() {
    setLoading(true)
    const [i, f, c] = await Promise.all([
      supabase
        .from('interventi')
        .select(
          '*, condominio:condomini(nome, indirizzo, citta, cap, codice_fiscale), fornitore:fornitori(nome, ragione_sociale)'
        )
        .order('created_at', { ascending: false }),
      supabase.from('fornitori').select('*').eq('attivo', true),
      supabase.from('condomini').select('id, nome').eq('attivo', true).order('nome'),
    ])
    setInterventi(i.data || [])
    setFornitori(f.data || [])
    setCondomini(c.data || [])
    setLoading(false)
  }

  const lista = useMemo(() => {
    let rows = [...interventi]
    if (filtroStato !== 'tutti') {
      rows = rows.filter((x) => x.stato === filtroStato)
    }
    if (filtroCondominio !== 'tutti') {
      rows = rows.filter((x) => x.condominio_id === filtroCondominio)
    }
    rows.sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0
      return ordineData === 'desc' ? tb - ta : ta - tb
    })
    return rows
  }, [interventi, filtroStato, filtroCondominio, ordineData])

  async function loadFotoUrls(paths) {
    const urls = {}
    for (const path of paths) {
      const { data } = await supabase.storage.from('segnalazioni').createSignedUrl(path, 3600)
      if (data && data.signedUrl) urls[path] = data.signedUrl
    }
    setFotoUrls(urls)
  }

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    let file_path = null
    let file_nome = null
    if (form.file) {
      const ext = form.file.name.split('.').pop() || 'pdf'
      file_path = (form.condominio_id || 'x') + '/' + Date.now() + '.' + ext
      file_nome = form.file.name
      const { error: upErr } = await supabase.storage.from('interventi').upload(file_path, form.file)
      if (upErr) {
        alert('Errore upload: ' + upErr.message)
        setSaving(false)
        return
      }
    }

    const fornitore = form.fornitore_id
      ? fornitori.find((x) => x.id === form.fornitore_id)
      : null

    const { error } = await supabase.from('interventi').insert({
      titolo: form.titolo,
      descrizione: form.descrizione || null,
      condominio_id: form.condominio_id,
      fornitore_id: form.fornitore_id || null,
      stato: form.fornitore_id ? 'aperto' : 'da_aprire',
      file_path,
      file_nome,
    })

    if (error) {
      alert('Errore: ' + error.message)
      setSaving(false)
      return
    }

    try {
      const nomeForn = fornitore
        ? fornitore.ragione_sociale || fornitore.nome
        : 'non ancora assegnato'
      await supabase.from('notizie').insert({
        condominio_id: form.condominio_id,
        titolo: 'Nuovo intervento: ' + form.titolo,
        contenuto:
          (form.descrizione ? form.descrizione + ' ' : '') +
          'Stato lavori aggiornato. Fornitore: ' +
          nomeForn +
          '.',
        published_at: new Date().toISOString(),
      })
    } catch (_) {}

    setSaving(false)
    setShowForm(false)
    setForm({ titolo: '', descrizione: '', condominio_id: '', fornitore_id: '', file: null })
    loadAll()
  }

  async function handleDelete(id, titolo, path) {
    if (!confirm('Eliminare intervento "' + (titolo || '') + '"?')) return
    if (path) {
      try {
        await supabase.storage.from('interventi').remove([path])
      } catch (_) {}
    }
    const { error } = await supabase.from('interventi').delete().eq('id', id)
    if (error) alert('Errore: ' + error.message)
    else loadAll()
  }

  async function assegnaFornitore(id, fornitoreId) {
    await supabase
      .from('interventi')
      .update({ fornitore_id: fornitoreId, stato: 'aperto' })
      .eq('id', id)
    loadAll()
  }

  async function setStato(id, stato) {
    const updates = { stato, updated_at: new Date().toISOString() }
    if (stato === 'chiuso') updates.data_fine = new Date().toISOString()
    const { error } = await supabase.from('interventi').update(updates).eq('id', id)
    if (error) {
      alert('Errore: ' + error.message)
      return
    }
    if (detail && detail.id === id) setDetail({ ...detail, ...updates })
    loadAll()
  }

  async function salvaNotaAdmin() {
    if (!detail || !notaAdmin.trim()) return
    setSavingNota(true)
    const stamp = format(new Date(), 'd/MM/yyyy HH:mm')
    const nuova = detail.note_admin
      ? detail.note_admin + '\n\n[' + stamp + '] ' + notaAdmin.trim()
      : '[' + stamp + '] ' + notaAdmin.trim()

    const { error } = await supabase
      .from('interventi')
      .update({ note_admin: nuova, updated_at: new Date().toISOString() })
      .eq('id', detail.id)

    setSavingNota(false)
    if (error) {
      alert('Errore salvataggio nota: ' + error.message)
      return
    }
    setNotaAdmin('')
    setDetail({ ...detail, note_admin: nuova })
    loadAll()
  }

  async function downloadPdf(i) {
    if (!i.file_path) return
    const { data, error } = await supabase.storage.from('interventi').download(i.file_path)
    if (error) {
      alert(error.message)
      return
    }
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = i.file_nome || 'intervento.pdf'
    a.click()
    URL.revokeObjectURL(url)
  }

  function indirizzoCompleto(c) {
    if (!c) return ''
    return [c.indirizzo, c.cap, c.citta].filter(Boolean).join(' · ')
  }

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Wrench}
        title="Interventi"
        subtitle="Assegna fornitori, note admin, chiudi lavori e consulta le foto"
        color="amber"
        action={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-teal-700"
          >
            <Plus size={16} /> Nuovo
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <select
          value={filtroStato}
          onChange={(e) => setFiltroStato(e.target.value)}
          className={SEL}
        >
          <option value="tutti">Stato: tutti</option>
          <option value="da_aprire">Da aprire</option>
          <option value="aperto">Aperto</option>
          <option value="in_corso">In corso</option>
          <option value="completato">Completato</option>
          <option value="chiuso">Chiuso</option>
        </select>
        <select
          value={filtroCondominio}
          onChange={(e) => setFiltroCondominio(e.target.value)}
          className={SEL}
        >
          <option value="tutti">Condominio: tutti</option>
          {condomini.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select
          value={ordineData}
          onChange={(e) => setOrdineData(e.target.value)}
          className={SEL}
        >
          <option value="desc">Data: più recenti</option>
          <option value="asc">Data: più vecchi</option>
        </select>
      </div>

      {showForm ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex justify-between mb-4">
              <h2 className="font-semibold text-lg">Nuovo intervento</h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                placeholder="Titolo *"
                value={form.titolo}
                onChange={(e) => setForm({ ...form, titolo: e.target.value })}
                className={INP}
              />
              <textarea
                rows={3}
                placeholder="Descrizione"
                value={form.descrizione}
                onChange={(e) => setForm({ ...form, descrizione: e.target.value })}
                className={INP}
              />
              <select
                required
                value={form.condominio_id}
                onChange={(e) => setForm({ ...form, condominio_id: e.target.value })}
                className={INP}
              >
                <option value="">Condominio *</option>
                {condomini.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
              <select
                value={form.fornitore_id}
                onChange={(e) => setForm({ ...form, fornitore_id: e.target.value })}
                className={INP}
              >
                <option value="">Fornitore (opzionale)</option>
                {fornitori.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.ragione_sociale || f.nome}
                  </option>
                ))}
              </select>
              <div>
                <label className="block text-sm font-medium mb-1">PDF allegato (opzionale)</label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      file: e.target.files && e.target.files[0] ? e.target.files[0] : null,
                    })
                  }
                />
                {form.file ? (
                  <p className="text-xs text-slate-500 mt-1">{form.file.name}</p>
                ) : null}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-teal-600 text-white py-3 rounded-xl font-medium disabled:opacity-60"
              >
                {saving ? 'Salvataggio...' : 'Crea intervento'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-8 text-slate-400">Caricamento...</div>
      ) : lista.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-100">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
            <Wrench size={24} />
          </div>
          <p>
            Nessun intervento
            {filtroStato !== 'tutti' || filtroCondominio !== 'tutti' ? ' con questi filtri' : ''}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((i) => (
            <div
              key={i.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4"
            >
              <div className="flex justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Wrench size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium text-slate-800">{i.titolo}</h3>
                    <p className="text-sm text-slate-500">{i.condominio && i.condominio.nome}</p>
                    {i.condominio && indirizzoCompleto(i.condominio) ? (
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin size={12} /> {indirizzoCompleto(i.condominio)}
                      </p>
                    ) : null}
                    {i.condominio && i.condominio.codice_fiscale ? (
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <Building2 size={12} /> CF: {i.condominio.codice_fiscale}
                      </p>
                    ) : null}
                  </div>
                </div>
                <span
                  className={
                    'text-xs px-2 py-0.5 rounded-full shrink-0 ' +
                    ((STATI[i.stato] && STATI[i.stato].color) || '')
                  }
                >
                  {(STATI[i.stato] && STATI[i.stato].label) || i.stato}
                </span>
              </div>
              {i.descrizione ? (
                <p className="text-sm text-slate-600 mt-2">{i.descrizione}</p>
              ) : null}
              <p className="text-xs text-slate-400 mt-2">
                {i.fornitore
                  ? 'Fornitore: ' + (i.fornitore.ragione_sociale || i.fornitore.nome)
                  : 'Non assegnato'}
                {i.created_at
                  ? ' · ' + format(new Date(i.created_at), 'd MMM yyyy', { locale: it })
                  : ''}
              </p>
              {i.note_admin ? (
                <div className="mt-2 bg-teal-50 border border-teal-100 rounded-lg p-2 text-xs text-slate-700 whitespace-pre-wrap">
                  <span className="font-medium text-teal-800">Note amministratore:</span>
                  {'\n'}
                  {i.note_admin}
                </div>
              ) : null}
              {i.note_fornitore ? (
                <div className="mt-2 bg-amber-50 border border-amber-100 rounded-lg p-2 text-xs text-slate-700 whitespace-pre-wrap">
                  <span className="font-medium text-amber-800">Note fornitore:</span>
                  {'\n'}
                  {i.note_fornitore}
                </div>
              ) : null}
              {i.foto_paths && i.foto_paths.length > 0 ? (
                <p className="text-xs text-teal-700 mt-1 flex items-center gap-1">
                  <Image size={12} /> {i.foto_paths.length} foto del fornitore
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => {
                    setDetail(i)
                    setNotaAdmin('')
                  }}
                  className="text-xs px-3 py-1.5 bg-teal-50 text-teal-800 rounded-lg"
                >
                  Dettaglio
                </button>
                {i.file_path ? (
                  <button
                    type="button"
                    onClick={() => downloadPdf(i)}
                    className="text-xs px-3 py-1.5 bg-slate-100 rounded-lg flex items-center gap-1"
                  >
                    <Download size={12} /> PDF
                  </button>
                ) : null}
                {!i.fornitore_id && fornitori.length > 0 ? (
                  <select
                    className="text-xs border rounded-lg px-2 py-1"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) assegnaFornitore(i.id, e.target.value)
                    }}
                  >
                    <option value="">Assegna fornitore...</option>
                    {fornitori.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.ragione_sociale || f.nome}
                      </option>
                    ))}
                  </select>
                ) : null}
                {i.stato !== 'chiuso' ? (
                  <button
                    type="button"
                    onClick={() => setStato(i.id, 'chiuso')}
                    className="text-xs px-3 py-1.5 bg-green-50 text-green-800 rounded-lg flex items-center gap-1"
                  >
                    <CheckCircle size={12} /> Chiudi
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStato(i.id, 'aperto')}
                    className="text-xs px-3 py-1.5 bg-blue-50 text-blue-800 rounded-lg"
                  >
                    Riapri
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(i.id, i.titolo, i.file_path)}
                  className="text-xs px-3 py-1.5 bg-red-50 text-red-700 rounded-lg flex items-center gap-1"
                >
                  <Trash2 size={12} /> Elimina
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {detail ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex justify-between mb-4">
              <h2 className="font-semibold text-lg">Dettaglio intervento</h2>
              <button type="button" onClick={() => setDetail(null)}>
                <X size={20} />
              </button>
            </div>
            <h3 className="font-medium text-slate-800">{detail.titolo}</h3>
            <p className="text-sm text-slate-500 mt-1">
              {detail.condominio && detail.condominio.nome}
              {detail.fornitore
                ? ' · Fornitore: ' + (detail.fornitore.ragione_sociale || detail.fornitore.nome)
                : ''}
            </p>
            {detail.condominio && indirizzoCompleto(detail.condominio) ? (
              <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                <MapPin size={14} /> {indirizzoCompleto(detail.condominio)}
              </p>
            ) : null}
            {detail.condominio && detail.condominio.codice_fiscale ? (
              <p className="text-sm text-slate-600 mt-1">
                <span className="font-medium">C.F. condominio:</span>{' '}
                {detail.condominio.codice_fiscale}
              </p>
            ) : null}
            <span
              className={
                'inline-block mt-2 text-xs px-2 py-0.5 rounded-full ' +
                ((STATI[detail.stato] && STATI[detail.stato].color) || '')
              }
            >
              {(STATI[detail.stato] && STATI[detail.stato].label) || detail.stato}
            </span>
            {detail.descrizione ? (
              <p className="text-sm text-slate-700 mt-3 bg-slate-50 rounded-xl p-3">
                {detail.descrizione}
              </p>
            ) : null}

            <div className="mt-4">
              <h4 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                <MessageSquare size={14} /> Note amministratore
              </h4>
              {detail.note_admin ? (
                <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 text-sm whitespace-pre-wrap mb-2">
                  {detail.note_admin}
                </div>
              ) : (
                <p className="text-xs text-slate-400 mb-2">Nessuna nota admin ancora</p>
              )}
              <div className="flex gap-2">
                <input
                  value={notaAdmin}
                  onChange={(e) => setNotaAdmin(e.target.value)}
                  placeholder="Aggiungi una nota..."
                  className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={salvaNotaAdmin}
                  disabled={savingNota || !notaAdmin.trim()}
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm disabled:opacity-50"
                >
                  {savingNota ? '...' : 'Salva'}
                </button>
              </div>
            </div>

            {detail.note_fornitore ? (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-slate-700 mb-1">Note fornitore</h4>
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm whitespace-pre-wrap">
                  {detail.note_fornitore}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-3">Nessuna nota del fornitore</p>
            )}

            {detail.foto_paths && detail.foto_paths.length > 0 ? (
              <div className="mt-3">
                <h4 className="text-sm font-medium text-slate-700 mb-2">Foto fornitore</h4>
                <div className="grid grid-cols-3 gap-2">
                  {detail.foto_paths.map((path) => (
                    <div
                      key={path}
                      className="aspect-square rounded-xl overflow-hidden bg-slate-100"
                    >
                      {fotoUrls[path] ? (
                        <a href={fotoUrls[path]} target="_blank" rel="noreferrer">
                          <img
                            src={fotoUrls[path]}
                            alt="Foto"
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Image size={24} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 mt-4">
              {detail.stato !== 'chiuso' ? (
                <button
                  type="button"
                  onClick={() => setStato(detail.id, 'chiuso')}
                  className="text-sm px-4 py-2 bg-green-600 text-white rounded-xl"
                >
                  Chiudi intervento
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStato(detail.id, 'aperto')}
                  className="text-sm px-4 py-2 bg-blue-600 text-white rounded-xl"
                >
                  Riapri intervento
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="text-sm px-4 py-2 bg-slate-100 rounded-xl"
              >
                Chiudi finestra
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
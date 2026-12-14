import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { FileText, Plus, X, Download, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import PageHeader from '../../components/PageHeader'
import { queuePush } from '../../lib/push'

const CATEGORIE = {
  regolamento: 'Regolamento',
  bilancio: 'Bilancio',
  verbale: 'Verbale',
  tabella: 'Tabelle millesimali',
  avviso: 'Avviso',
  altro: 'Altro',
}

export default function AdminDocumenti() {
  const [docs, setDocs] = useState([])
  const [condomini, setCondomini] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [filtro, setFiltro] = useState('tutti')
  const [form, setForm] = useState({
    titolo: '',
    categoria: 'altro',
    condominio_id: '',
    file: null,
    is_pubblico: true,
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const [d, c] = await Promise.all([
      supabase
        .from('documenti')
        .select('*, condominio:condomini(nome)')
        .order('created_at', { ascending: false }),
      supabase.from('condomini').select('id, nome').eq('attivo', true),
    ])
    setDocs(d.data || [])
    setCondomini(c.data || [])
    setLoading(false)
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!form.file || !form.condominio_id) return
    setUploading(true)

    const ext = form.file.name.split('.').pop() || 'pdf'
    const path = form.condominio_id + '/' + Date.now() + '.' + ext

    const { error: upErr } = await supabase.storage.from('documenti').upload(path, form.file)
    if (upErr) {
      alert('Errore upload: ' + upErr.message)
      setUploading(false)
      return
    }

    const titoloFinale = form.titolo || form.file.name

    const { error } = await supabase.from('documenti').insert({
      condominio_id: form.condominio_id,
      titolo: titoloFinale,
      categoria: form.categoria,
      file_path: path,
      file_nome: form.file.name,
      file_size: form.file.size,
      is_pubblico: form.is_pubblico,
      caricato_da: null,
    })

    setUploading(false)
    if (error) {
      alert('Errore: ' + error.message)
      return
    }

    // Notifica push solo se il documento è pubblico
    if (form.is_pubblico) {
      try {
        await queuePush({
          title: 'Nuovo documento',
          body: titoloFinale,
          url: '/app/documenti',
          condominio_id: form.condominio_id,
          ruolo: 'condomino',
        })
      } catch (_) {}
    }

    setShowForm(false)
    setForm({ titolo: '', categoria: 'altro', condominio_id: '', file: null, is_pubblico: true })
    load()
  }

  async function download(doc) {
    const { data, error } = await supabase.storage.from('documenti').download(doc.file_path)
    if (error) {
      alert('Errore download')
      return
    }
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.file_nome || doc.titolo
    a.click()
    URL.revokeObjectURL(url)
  }

  async function elimina(id, path) {
    if (!confirm('Eliminare questo documento?')) return
    if (path) {
      try {
        await supabase.storage.from('documenti').remove([path])
      } catch (_) {}
    }
    const { error } = await supabase.from('documenti').delete().eq('id', id)
    if (error) alert('Errore: ' + error.message)
    else load()
  }

  const filtrati =
    filtro === 'da_condomino'
      ? docs.filter((d) => d.is_pubblico === false)
      : filtro === 'pubblici'
        ? docs.filter((d) => d.is_pubblico !== false)
        : docs

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FileText}
        title="Documenti"
        subtitle="Carica, filtra e gestisci i file del condominio"
        color="blue"
        action={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-teal-700"
          >
            <Plus size={16} /> Carica
          </button>
        }
      />

      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setFiltro('tutti')}
          className={
            'text-xs px-3 py-1.5 rounded-full ' +
            (filtro === 'tutti' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700')
          }
        >
          Tutti
        </button>
        <button
          type="button"
          onClick={() => setFiltro('da_condomino')}
          className={
            'text-xs px-3 py-1.5 rounded-full ' +
            (filtro === 'da_condomino' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700')
          }
        >
          Da condomini
        </button>
        <button
          type="button"
          onClick={() => setFiltro('pubblici')}
          className={
            'text-xs px-3 py-1.5 rounded-full ' +
            (filtro === 'pubblici' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700')
          }
        >
          Pubblicati
        </button>
      </div>

      {showForm ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">Carica documento</h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Condominio *</label>
                <select
                  required
                  value={form.condominio_id}
                  onChange={(e) => setForm({ ...form, condominio_id: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Seleziona...</option>
                  {condomini.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Titolo</label>
                <input
                  value={form.titolo}
                  onChange={(e) => setForm({ ...form, titolo: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Categoria</label>
                <select
                  value={form.categoria}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {Object.entries(CATEGORIE).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">File *</label>
                <input
                  type="file"
                  required
                  onChange={(e) =>
                    setForm({
                      ...form,
                      file: e.target.files && e.target.files[0] ? e.target.files[0] : null,
                    })
                  }
                  className="w-full text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_pubblico}
                  onChange={(e) => setForm({ ...form, is_pubblico: e.target.checked })}
                />
                Visibile ai condomini
              </label>
              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-teal-600 text-white py-3 rounded-xl font-medium hover:bg-teal-700 disabled:opacity-60"
              >
                {uploading ? 'Caricamento...' : 'Carica'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-8 text-slate-400">Caricamento...</div>
      ) : filtrati.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-100">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <FileText size={24} />
          </div>
          <p>Nessun documento</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrati.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3"
            >
              <div className="w-11 h-11 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center shrink-0">
                <FileText size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-slate-800 truncate flex items-center gap-2 flex-wrap">
                  <span>{d.titolo}</span>
                  {d.is_pubblico === false ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                      Da condomino
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800">
                      Pubblico
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400">
                  {(d.condominio && d.condominio.nome) || ''}
                  {' · '}
                  {CATEGORIE[d.categoria] || d.categoria}
                  {d.created_at
                    ? ' · ' + format(new Date(d.created_at), 'd MMM yyyy', { locale: it })
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => download(d)}
                className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg"
              >
                <Download size={18} />
              </button>
              <button
                type="button"
                onClick={() => elimina(d.id, d.file_path)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
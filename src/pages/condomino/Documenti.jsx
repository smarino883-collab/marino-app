import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { FileText, Download, Upload, X, FolderOpen } from 'lucide-react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import PageHeader from '../../components/PageHeader'

const CATEGORIE = {
  regolamento: 'Regolamento',
  bilancio: 'Bilancio',
  verbale: 'Verbale',
  tabella: 'Tabelle millesimali',
  avviso: 'Avviso',
  altro: 'Altro',
}

export default function Documenti() {
  const { condominio } = useAuth()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({ titolo: '', categoria: 'altro', file: null })
  const [filtro, setFiltro] = useState('tutti')

  useEffect(() => {
    if (condominio) load()
  }, [condominio])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('documenti')
      .select('*')
      .eq('condominio_id', condominio.id)
      .order('created_at', { ascending: false })
    setDocs(data || [])
    setLoading(false)
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!form.file) return
    setUploading(true)

    const ext = form.file.name.split('.').pop()
    const path = condominio.id + '/' + Date.now() + '.' + ext

    const { error: upErr } = await supabase.storage.from('documenti').upload(path, form.file)
    if (upErr) {
      alert('Errore upload: ' + upErr.message)
      setUploading(false)
      return
    }

    const { error: insErr } = await supabase.from('documenti').insert({
      condominio_id: condominio.id,
      titolo: form.titolo || form.file.name,
      categoria: form.categoria,
      file_path: path,
      file_nome: form.file.name,
      file_size: form.file.size,
      caricato_da: null,
      is_pubblico: false,
    })

    if (insErr) {
      alert('Errore salvataggio: ' + insErr.message)
      setUploading(false)
      return
    }

    setUploading(false)
    setShowUpload(false)
    setForm({ titolo: '', categoria: 'altro', file: null })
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

  const filtrati = filtro === 'tutti' ? docs : docs.filter((d) => d.categoria === filtro)

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FileText}
        title="Documenti"
        subtitle="Scarica i file del condominio o invia un documento all’amministratore"
        color="blue"
        action={
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-teal-700"
          >
            <Upload size={16} /> Carica
          </button>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFiltro('tutti')}
          className={
            'shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ' +
            (filtro === 'tutti' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border')
          }
        >
          Tutti
        </button>
        {Object.entries(CATEGORIE).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFiltro(k)}
            className={
              'shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ' +
              (filtro === k ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border')
            }
          >
            {v}
          </button>
        ))}
      </div>

      {showUpload ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">Carica documento</h2>
              <button type="button" onClick={() => setShowUpload(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Titolo</label>
                <input
                  value={form.titolo}
                  onChange={(e) => setForm({ ...form, titolo: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Nome del documento"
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
                <label className="block text-sm font-medium mb-1">File</label>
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
              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-teal-600 text-white py-3 rounded-xl font-medium disabled:opacity-60 hover:bg-teal-700"
              >
                {uploading ? 'Caricamento...' : 'Carica documento'}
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
            <FolderOpen size={24} />
          </div>
          <p>Nessun documento disponibile</p>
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
                <h3 className="font-medium text-slate-800 truncate">{d.titolo}</h3>
                <p className="text-xs text-slate-400">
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
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
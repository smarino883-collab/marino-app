import { useEffect, useState, useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { Wrench, X, Image } from 'lucide-react'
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

const SEL = 'border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white'

export default function InterventiCondomino() {
  const { condominio } = useAuth()
  const [lista, setLista] = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)
  const [fotoUrls, setFotoUrls] = useState({})
  const [filtroStato, setFiltroStato] = useState('tutti')
  const [ordineData, setOrdineData] = useState('desc')

  useEffect(() => {
    if (condominio) load()
  }, [condominio])

  useEffect(() => {
    if (detail && detail.foto_paths && detail.foto_paths.length) {
      loadFotoUrls(detail.foto_paths)
    } else {
      setFotoUrls({})
    }
  }, [detail && detail.id, detail && detail.foto_paths])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('interventi')
      .select('*, fornitore:fornitori(nome, ragione_sociale)')
      .eq('condominio_id', condominio.id)
      .order('created_at', { ascending: false })
    setLista(data || [])
    setLoading(false)
  }

  async function loadFotoUrls(paths) {
    const urls = {}
    for (const path of paths) {
      const { data } = await supabase.storage.from('segnalazioni').createSignedUrl(path, 3600)
      if (data && data.signedUrl) urls[path] = data.signedUrl
    }
    setFotoUrls(urls)
  }

  const filtrati = useMemo(() => {
    let rows = [...lista]
    if (filtroStato !== 'tutti') {
      rows = rows.filter((x) => x.stato === filtroStato)
    }
    rows.sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0
      return ordineData === 'desc' ? tb - ta : ta - tb
    })
    return rows
  }, [lista, filtroStato, ordineData])

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Wrench}
        title="Interventi e lavori"
        subtitle="Interventi gestiti dall’amministratore: stato, note e foto del fornitore"
        color="amber"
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
          value={ordineData}
          onChange={(e) => setOrdineData(e.target.value)}
          className={SEL}
        >
          <option value="desc">Data: più recenti</option>
          <option value="asc">Data: più vecchi</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-400">Caricamento...</div>
      ) : filtrati.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-100">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
            <Wrench size={24} />
          </div>
          <p className="text-sm">
            Nessun intervento{filtroStato !== 'tutti' ? ' con questo filtro' : ' al momento'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrati.map((i) => {
            const st = STATI[i.stato] || STATI.da_aprire
            const nFoto = (i.foto_paths && i.foto_paths.length) || 0
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setDetail(i)}
                className="w-full text-left bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:border-teal-200 transition"
              >
                <div className="flex justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Wrench size={18} />
                    </div>
                    <h3 className="font-medium text-slate-800">{i.titolo}</h3>
                  </div>
                  <span className={'text-xs px-2 py-0.5 rounded-full shrink-0 ' + st.color}>
                    {st.label}
                  </span>
                </div>
                {i.descrizione ? (
                  <p className="text-sm text-slate-600 mt-2 line-clamp-2">{i.descrizione}</p>
                ) : null}
                <p className="text-xs text-slate-400 mt-2">
                  {i.fornitore
                    ? 'Fornitore: ' + (i.fornitore.ragione_sociale || i.fornitore.nome)
                    : 'Fornitore non ancora assegnato'}
                  {i.created_at
                    ? ' · ' + format(new Date(i.created_at), 'd MMM yyyy', { locale: it })
                    : ''}
                </p>
                {i.note_fornitore ? (
                  <p className="text-xs text-amber-800 mt-1">Ci sono aggiornamenti del fornitore</p>
                ) : null}
                {nFoto > 0 ? (
                  <p className="text-xs text-teal-700 mt-0.5 flex items-center gap-1">
                    <Image size={12} /> {nFoto} foto
                  </p>
                ) : null}
              </button>
            )
          })}
        </div>
      )}

      {detail ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex justify-between mb-4">
              <h2 className="font-semibold text-lg">Dettaglio intervento</h2>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X size={20} />
              </button>
            </div>

            <h3 className="font-medium text-slate-800 text-lg">{detail.titolo}</h3>
            <span
              className={
                'inline-block mt-2 text-xs px-2 py-0.5 rounded-full ' +
                ((STATI[detail.stato] && STATI[detail.stato].color) || '')
              }
            >
              {(STATI[detail.stato] && STATI[detail.stato].label) || detail.stato}
            </span>

            <p className="text-sm text-slate-500 mt-2">
              {detail.fornitore
                ? 'Fornitore: ' + (detail.fornitore.ragione_sociale || detail.fornitore.nome)
                : 'Fornitore non ancora assegnato'}
            </p>

            {detail.descrizione ? (
              <div className="mt-3 bg-slate-50 rounded-xl p-3 text-sm text-slate-700">
                {detail.descrizione}
              </div>
            ) : null}

            {detail.note_fornitore ? (
              <div className="mt-3">
                <h4 className="text-sm font-medium text-slate-700 mb-1">
                  Aggiornamenti del fornitore
                </h4>
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm text-slate-700 whitespace-pre-wrap">
                  {detail.note_fornitore}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-3">
                Nessuna nota del fornitore al momento
              </p>
            )}

            {detail.foto_paths && detail.foto_paths.length > 0 ? (
              <div className="mt-3">
                <h4 className="text-sm font-medium text-slate-700 mb-2">Foto</h4>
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
                            alt="Foto intervento"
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

            <p className="text-xs text-slate-400 mt-4 pt-3 border-t border-slate-100">
              {detail.created_at
                ? 'Aperto il ' +
                  format(new Date(detail.created_at), 'd MMMM yyyy', { locale: it })
                : ''}
            </p>

            <button
              type="button"
              onClick={() => setDetail(null)}
              className="mt-4 w-full py-2.5 bg-slate-100 rounded-xl text-sm font-medium"
            >
              Chiudi
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search, Upload } from 'lucide-react'
import Analysis from './components/Analysis.jsx'
import Headshot from './components/Headshot.jsx'
import { BASE, TEAMS, avg, fmt, norm } from './lib'

const DATA_URL = `${import.meta.env.BASE_URL}data/nba_players.json`
const button = 'flex items-center gap-2 rounded-md bg-slate-700 px-3 py-2 text-sm font-medium hover:bg-slate-600'

function parse(json) {
  const ok = Array.isArray(json?.players) && json.players.every((p) => p.id && p.name && p.team && Array.isArray(p.games))
  if (!ok) throw new Error('Nieprawidłowy format pliku.')
  return json
}

export default function App() {
  const [data, setData] = useState(null)
  const [source, setSource] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [team, setTeam] = useState('')
  const [id, setId] = useState(null)

  async function load(getJson, label) {
    setLoading(true)
    setError('')
    try {
      setData(parse(await getJson()))
      setSource(label)
    } catch (e) {
      setError(`Nie udało się wczytać danych. ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  const refresh = () => load(async () => {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  }, 'Serwer')

  useEffect(() => { refresh() }, [])

  const importFile = (e) => {
    const file = e.target.files[0]
    if (file) load(async () => JSON.parse(await file.text()), 'Import')
    e.target.value = ''
  }

  const players = data?.players ?? []
  const counts = useMemo(() => players.reduce((c, p) => ({ ...c, [p.team]: (c[p.team] || 0) + 1 }), {}), [data])
  const matches = players.filter((p) =>
    (!team || p.team === team) && norm(`${p.name} ${p.team} ${TEAMS[p.team] ?? ''}`).includes(norm(query.trim())))
  const teamPlayers = team ? players.filter((p) => p.team === team) : players
  const player = teamPlayers.find((p) => p.id === id) ?? teamPlayers[0]

  const pick = (p) => { setId(p.id); setQuery(''); setOpen(false) }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">NBA Props</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs">
            <span className={`h-2 w-2 rounded-full ${error ? 'bg-red-500' : data?.updatedAt ? 'bg-green-500' : 'bg-amber-400'}`} />
            {loading ? 'Wczytywanie…' : data?.updatedAt
              ? `${source}: aktualizacja ${new Date(data.updatedAt).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}`
              : 'Brak danych'}
          </span>
          <button onClick={refresh} disabled={loading} className={button}><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Odśwież</button>
          <label className={`${button} cursor-pointer focus-within:ring-2`}><Upload size={16} />Importuj JSON
            <input type="file" accept=".json" onChange={importFile} className="sr-only" />
          </label>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-500/20 p-3 text-red-300">{error}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
          <Search size={18} className="absolute left-3 top-3 text-slate-400" />
          <input value={query} placeholder="Szukaj zawodnika lub drużyny" aria-label="Szukaj"
            onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
            onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); if (e.key === 'Enter' && matches[0]) pick(matches[0]) }}
            className="w-full rounded-lg bg-slate-800 py-2.5 pl-10 pr-3" />
          {open && (
            <ul className="absolute z-10 mt-1 max-h-80 w-full overflow-y-auto rounded-lg border border-slate-600 bg-slate-800 shadow-xl">
              {matches.slice(0, 40).map((p) => (
                <li key={p.id}>
                  <button onClick={() => pick(p)} className="flex w-full justify-between px-3 py-2 text-left hover:bg-slate-700">
                    <span>{p.name}</span><span className="text-slate-400">{p.team}</span>
                  </button>
                </li>
              ))}
              {!matches.length && <li className="p-3 text-slate-400">Brak wyników. Sprawdź pisownię lub filtr drużyny.</li>}
            </ul>
          )}
        </div>
        <select value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Drużyna" className="rounded-lg bg-slate-800 px-3 py-2.5">
          <option value="">Wszystkie drużyny ({players.length})</option>
          {Object.entries(TEAMS).map(([k, name]) => <option key={k} value={k}>{name} ({counts[k] || 0})</option>)}
        </select>
      </div>

      <nav aria-label="Drużyny" className="flex gap-2 overflow-x-auto pb-2">
        {['', ...Object.keys(TEAMS)].map((k) => (
          <button key={k} onClick={() => setTeam(k)} aria-pressed={team === k} title={TEAMS[k]}
            className={`shrink-0 rounded-full px-3 py-1 text-sm ${team === k ? 'bg-sky-400 font-bold text-slate-900' : 'bg-slate-800 hover:bg-slate-700'}`}>
            {k || 'Wszystkie'} <span className="opacity-60">{k ? counts[k] || 0 : players.length}</span>
          </button>
        ))}
      </nav>

      {player ? (
        <>
          <section className="rounded-xl bg-slate-800 p-4">
            <div className="flex items-center gap-4">
              <Headshot key={player.id} player={player} className="h-20 w-28 shrink-0 rounded-lg text-2xl" />
              <div>
                <h2 className="text-2xl font-bold">{player.name}</h2>
                <p className="text-slate-400">{TEAMS[player.team] ?? player.team}, mecze: {player.games.length}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
              {BASE.map((k) => (
                <div key={k} className="rounded-lg bg-slate-900 py-2">
                  <dt className="text-xs text-slate-400">{k}</dt>
                  <dd className="text-xl font-bold">{fmt(avg(player.games.map((g) => g[k])))}</dd>
                </div>
              ))}
            </dl>
          </section>
          <Analysis player={player} />
        </>
      ) : !loading && (
        <p className="rounded-xl bg-slate-800 p-8 text-center text-slate-400">
          {players.length ? 'Brak zawodników tej drużyny w danych.' : 'Brak danych. Uruchom scripts/update_nba_stats.py i kliknij „Odśwież” albo zaimportuj plik JSON.'}
        </p>
      )}
    </div>
  )
}

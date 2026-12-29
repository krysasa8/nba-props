import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BASE, CATEGORIES, avg, date, fmt, median, opponent, value } from '../lib'

const GREEN = '#22c55e'
const RED = '#ef4444'
const RANGES = [['L5', 5], ['L10', 10], ['L20', 20], ['Cały sezon', 0]]
const PLACES = [['Wszystkie', null], ['U siebie (Home)', 1], ['Na wyjeździe (Away)', 0]]

function Choices({ options, active, onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map(([label, v]) => (
        <button key={label} onClick={() => onChange(v)} aria-pressed={active === v}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${active === v ? 'bg-sky-400 text-slate-900' : 'bg-slate-700/60 hover:bg-slate-700'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

function Tip({ active, payload, cat }) {
  if (!active || !payload?.length) return null
  const g = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-600 bg-slate-900 p-3 text-sm">
      <div className="text-slate-400">{g.d}, {opponent(g)}</div>
      <div className="font-bold">{cat}: {g.v}</div>
      <div>MIN: {g.MIN}</div>
    </div>
  )
}

export default function Analysis({ player }) {
  const [cat, setCat] = useState('PTS')
  const [range, setRange] = useState(10)
  const [place, setPlace] = useState(null)
  const [line, setLine] = useState(0)
  const [text, setText] = useState('0')

  const commit = (n) => { setLine(n); setText(String(n)) }

  // Nowy zawodnik lub kategoria: linia startowa = mediana sezonu zaokrąglona do .5
  useEffect(() => {
    commit(Math.floor(median(player.games.map((g) => value(g, cat)))) + 0.5)
  }, [player.id, cat])

  const type = (raw) => {
    if (!/^\d*[.,]?\d*$/.test(raw)) return
    setText(raw)
    const n = parseFloat(raw.replace(',', '.'))
    if (Number.isFinite(n)) setLine(n)
  }

  let games = player.games.filter((g) => place === null || g.h === place)
  if (range) games = games.slice(-range)
  const data = games.map((g, i) => ({ ...g, v: value(g, cat), key: i }))
  const values = data.map((g) => g.v)
  const hits = values.filter((v) => v >= line).length
  const rate = values.length ? Math.round((hits / values.length) * 100) : 0

  return (
    <>
      <section className="space-y-4 rounded-xl bg-slate-800 p-4">
        <Choices options={Object.keys(CATEGORIES).map((k) => [k, k])} active={cat} onChange={setCat} />
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="line" className="font-medium">Linia {cat}</label>
          <div className="flex items-center gap-1">
            <button aria-label="Zmniejsz linię" onClick={() => commit(Math.max(0, line - 0.5))} className="rounded-md bg-slate-700 p-3"><Minus size={18} /></button>
            <input id="line" inputMode="decimal" value={text} onChange={(e) => type(e.target.value)}
              onBlur={() => setText(String(line))}
              className="w-24 rounded-md border border-slate-600 bg-slate-900 py-1.5 text-center text-2xl font-bold" />
            <button aria-label="Zwiększ linię" onClick={() => commit(line + 0.5)} className="rounded-md bg-slate-700 p-3"><Plus size={18} /></button>
          </div>
        </div>
        <Choices options={RANGES} active={range} onChange={setRange} />
        <Choices options={PLACES} active={place} onChange={setPlace} />

        {!data.length ? <p className="py-8 text-center text-slate-400">Brak meczów dla tych filtrów. Zmień lokalizację.</p> : (
          <>
            <div className="rounded-lg bg-slate-900 p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-sm text-slate-400">Hit Rate (Over)</div>
                  <div className="text-4xl font-black" style={{ color: rate >= 50 ? GREEN : RED }}>{hits}/{values.length} ({rate}%)</div>
                </div>
                <dl className="flex gap-6">
                  {[['Średnia', fmt(avg(values))], ['Mediana', fmt(median(values))], ['Min / Max', `${Math.min(...values)} / ${Math.max(...values)}`]].map(([k, v]) => (
                    <div key={k}><dt className="text-sm text-slate-400">{k}</dt><dd className="text-xl font-bold">{v}</dd></div>
                  ))}
                </dl>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-red-500">
                <div className="h-full bg-green-500" style={{ width: `${rate}%` }} />
              </div>
            </div>

            <div className="overflow-x-auto">
              <div style={{ minWidth: data.length * 34 }}>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={data} margin={{ top: 24, right: 8, left: -24 }}>
                    <CartesianGrid vertical={false} stroke="#334155" />
                    <XAxis dataKey="key" tickFormatter={(i) => (data[i] ? date(data[i].d) : '')} stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} domain={[0, (max) => Math.ceil(Math.max(max, line) * 1.1) || 1]} />
                    <Tooltip content={<Tip cat={cat} />} cursor={{ fill: '#ffffff10' }} />
                    <Bar dataKey="v" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
                      {data.map((g) => <Cell key={g.key} fill={g.v >= line ? GREEN : RED} />)}
                      <LabelList dataKey="v" position="top" fill="#e2e8f0" fontSize={12} />
                    </Bar>
                    <ReferenceLine y={line} stroke="#f8fafc" strokeWidth={2} strokeDasharray="6 4" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="overflow-x-auto rounded-xl bg-slate-800 p-4">
        <h2 className="mb-3 text-lg font-bold">Ostatnie mecze</h2>
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="text-slate-400">
            <tr>{['Data', 'Rywal', ...BASE, `Linia ${fmt(line)}`].map((h) => (
              <th key={h} className={`px-2 py-2 text-left font-medium ${CATEGORIES[cat].includes(h) ? 'bg-sky-400/15 text-sky-300' : ''}`}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {[...data].reverse().map((g) => (
              <tr key={g.key} className="border-t border-slate-700">
                <td className="px-2 py-2">{date(g.d)}</td>
                <td className="px-2">{opponent(g)}</td>
                {BASE.map((k) => <td key={k} className={`px-2 ${CATEGORIES[cat].includes(k) ? 'bg-sky-400/15 font-bold' : ''}`}>{g[k]}</td>)}
                <td className="px-2">
                  <span className={`rounded px-2 py-0.5 font-bold ${g.v >= line ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {g.v >= line ? 'Over' : 'Under'} ({g.v})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

export const TEAMS = Object.fromEntries(
  ('ATL:Atlanta Hawks,BOS:Boston Celtics,BKN:Brooklyn Nets,CHA:Charlotte Hornets,CHI:Chicago Bulls,' +
  'CLE:Cleveland Cavaliers,DAL:Dallas Mavericks,DEN:Denver Nuggets,DET:Detroit Pistons,GSW:Golden State Warriors,' +
  'HOU:Houston Rockets,IND:Indiana Pacers,LAC:LA Clippers,LAL:Los Angeles Lakers,MEM:Memphis Grizzlies,' +
  'MIA:Miami Heat,MIL:Milwaukee Bucks,MIN:Minnesota Timberwolves,NOP:New Orleans Pelicans,NYK:New York Knicks,' +
  'OKC:Oklahoma City Thunder,ORL:Orlando Magic,PHI:Philadelphia 76ers,PHX:Phoenix Suns,POR:Portland Trail Blazers,' +
  'SAC:Sacramento Kings,SAS:San Antonio Spurs,TOR:Toronto Raptors,UTA:Utah Jazz,WAS:Washington Wizards')
    .split(',').map((t) => t.split(':'))
)

export const BASE = ['MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK']
export const CATEGORIES = {
  PTS: ['PTS'], REB: ['REB'], AST: ['AST'], STL: ['STL'], BLK: ['BLK'],
  PRA: ['PTS', 'REB', 'AST'], PR: ['PTS', 'REB'], PA: ['PTS', 'AST'], RA: ['REB', 'AST'],
}

export const value = (game, cat) => CATEGORIES[cat].reduce((sum, k) => sum + game[k], 0)
export const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
export const median = (a) => {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const fmt = (n) => n.toLocaleString('pl-PL', { maximumFractionDigits: 1 })
export const date = (d) => d.split('-').reverse().slice(0, 2).join('.')
export const opponent = (g) => `${g.h ? 'vs' : '@'} ${g.opp}`
// Normalizacja: "Jokic" znajdzie "Jokić".
export const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

import { useState } from 'react'

export default function Headshot({ player, className }) {
  const [failed, setFailed] = useState(false)
  const initials = player.name.split(' ').map((w) => w[0]).slice(0, 2).join('')
  return failed ? (
    <div className={`${className} grid place-items-center bg-slate-700 font-bold`}>{initials}</div>
  ) : (
    <img src={player.img} alt={player.name} loading="lazy" onError={() => setFailed(true)}
      className={`${className} bg-slate-700 object-cover`} />
  )
}

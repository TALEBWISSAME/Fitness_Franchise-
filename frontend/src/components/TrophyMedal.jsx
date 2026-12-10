import { useId } from 'react'

export function TrophySymbol({ code }) {
  if (code === 'ON_TRACK') return <><path d="M7 3h10v5a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4M12 13v6m-4 2h8m-7-2h6" /></>
  if (code === 'TEN_WORKOUTS') return <><path d="m12 3 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 3Z" /><path d="M3 16v4l4 2m14-6v4l-4 2" /></>
  return <path d="M13 2c1 5-4 6-3 10 2-1 3-3 3-4 4 3 6 6 5 9a6 6 0 0 1-12-1c0-4 3-6 3-9 1 1 1 2 1 3 2-2 3-5 3-8Z" />
}
export function TrophyStateIcon({ unlocked }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {unlocked ? <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> : <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>}
  </svg>
}
export default function TrophyMedal({ code, muted = false, shine = false }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const metal = code === 'FIRST_WORKOUT' ? ['#ffe2ba', '#ca8344', '#75401f', '#e3b17a'] : code === 'ON_TRACK' ? ['#ffffff', '#bfcbd2', '#52616d', '#e4eef2'] : ['#fff0b5', '#e8b552', '#a86717', '#f6d782']
  return <svg className={`trophy-medal${muted ? ' trophy-medal-muted' : ''}${shine ? ' trophy-medal-shine' : ''}`} viewBox="0 0 160 180" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-gold`} x1="25" y1="40" x2="137" y2="160" gradientUnits="userSpaceOnUse"><stop stopColor={metal[0]} /><stop offset=".28" stopColor={metal[1]} /><stop offset=".6" stopColor={metal[2]} /><stop offset="1" stopColor={metal[3]} /></linearGradient>
      <radialGradient id={`${id}-core`}><stop stopColor="#754019" /><stop offset="1" stopColor="#211a15" /></radialGradient>
    </defs>
    <path d="M44 8h27l25 51-25 15L44 8Z" fill="#d85913" /><path d="M89 8h27L89 74 64 59 89 8Z" fill="#ff7e23" /><path d="m52 8 26 55m29-55L82 64" stroke="#ffd08b" strokeWidth="3" opacity=".55" />
    <path d="m80 46 13 7 15-1 8 12 14 6 2 15 9 12-5 14 1 15-12 9-6 14-15 2-12 9-14-5-15 1-9-12-14-6-2-15-9-12 5-14-1-15 12-9 6-14 15-2 12-9Z" fill={`url(#${id}-gold)`} />
    <circle cx="80" cy="102" r="48" fill="#17191a" stroke="#754a21" strokeWidth="2" />
    <circle cx="80" cy="102" r="42" fill={`url(#${id}-core)`} stroke={`url(#${id}-gold)`} strokeWidth="2" />
    {Array.from({ length: 16 }, (_, i) => <path key={i} d="M80 57v3" stroke={metal[1]} strokeWidth="1.5" transform={`rotate(${i * 22.5} 80 102)`} />)}
    <svg x="57" y="78" width="46" height="46" viewBox="0 0 24 24" stroke={metal[3]} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><TrophySymbol code={code} /></svg>
    <path className="trophy-medal-glint" d="m41 115 59-58 17 18-61 58Z" fill="#fff2c2" opacity="0" />
    <path d="m36 150 8 3m72-1 8-4" stroke="#d7a448" strokeWidth="2" strokeLinecap="round" />
  </svg>
}

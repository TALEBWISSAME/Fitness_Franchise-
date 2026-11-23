const paths = {
  dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  members: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  program: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12h8M8 16h5',
  chart: 'M3 3v18h18M7 15l4-5 4 3 6-8',
  calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 11h16M8 15h2M14 15h2',
  dumbbell: 'M6 4v16M3 8v8M18 4v16M21 8v8M6 12h12',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  logout: 'M9 4H4v16h5M12 12h10M18 8l4 4-4 4',
  profile: 'M4 21v-2a8 8 0 0 1 16 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  home: 'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
  check: 'M5 12l4 4L19 6', plus: 'M12 5v14M5 12h14', menu: 'M3 6h18M3 12h18M3 18h18',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
}
export default function TrainingIcon({ name, ...props }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name] || paths.dumbbell} /></svg>
}

import type { CSSProperties } from 'react'
const paths = {
  phone:'M5.1 3H8l2 5-2.2 1.9a14 14 0 0 0 6.35 6.3L16 14l5 2v2.9a2.1 2.1 0 0 1-2.32 2.09C10.5 20.08 3.9 13.5 3 5.33A2.12 2.12 0 0 1 5.1 3Z',
  person:'M16.1 7.4a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0ZM4.7 21v-1.1A5.35 5.35 0 0 1 10 14.5h4a5.35 5.35 0 0 1 5.3 5.4V21',
  people:'M14.25 7.2a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0ZM3 20v-1a5 5 0 0 1 5-5h4.6a5 5 0 0 1 5 5v1m-.5-16a3.7 3.7 0 0 1 0 6.5m1.4 3.7A4.5 4.5 0 0 1 21 18v1.8',
  branch:'M5 20V8m0 8c0-6 13-1 13-9M7.3 5.5a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0Zm13.1-.7a2.3 2.3 0 1 1-4.6 0A2.3 2.3 0 0 1 20.4 4.8Z',
  swap:'M3 7h17l-4-4m4 14H3l4 4',
  dice:'M9 3h6a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6ZM8 8h.2M12 12h.2m3.8 4h.2',
  eye:'M2.2 12s3.6-6.4 9.8-6.4 9.8 6.4 9.8 6.4-3.6 6.4-9.8 6.4S2.2 12 2.2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  nextDay:'M3 16a9 9 0 1 1 6 4M3 11v5h5m4-8v4l3 2',
  mail:'M3 5h18v14H3ZM3 6l9 7 9-7',
  keys:'M15.5 3a5.5 5.5 0 0 0-5.3 7L3 17.2V21h3.8l.2-2.8h3l.2-2.6 3.7-2A5.5 5.5 0 1 0 15.5 3Zm1.3 4.2h.2',
  box:'M3.2 7 12 2.7 20.8 7v10L12 21.3 3.2 17ZM3.2 7l8.8 4.4L20.8 7M12 11.5v9.7M7.9 4.8l8.6 4.3',
  hourglass:'M5 2h14M5 22h14M7 2v4c0 3 4 5 5 6-1 1-5 3-5 6v4M17 2v4c0 3-4 5-5 6 1 1 5 3 5 6v4',
  grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  dots:'M5 12h.25M12 12h.25M19 12h.25',
  archive:'M3 4h18v4H3ZM4 8h16v12H4ZM10 12h4',
  send:'M21 3 3 10l7 3 3 8L21 3Zm0 0L10 13',
  skip:'M5 5l9 7-9 7V5Zm13 0v14',
  expand:'M14.5 4H20v5.5m-16 5v5.5h5.5M20 4l-6 6m-4 4-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6 6-6-6 6-6',
  sound: 'M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zm13 1 5 5m-5 0 5-5',
  gear: 'M4 7h6m4 0h6M4 17h10m4 0h2M12 4a2.9 2.9 0 1 1-.001 5.8A2.9 2.9 0 0 1 12 4M16 14a3 3 0 1 1-.001 6A3 3 0 0 1 16 14',
  x: 'M6 6l12 12M6 18 18 6',
  down: 'M5 9l7 7 7-7',
  next: 'M9 5l7 7-7 7',
  prev: 'M15 5l-7 7 7 7',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  rotate: 'M3 6v5h5m-5 0a9 9 0 1 1 2.5 7',
  right: 'M21 6v5h-5m5 0a9 9 0 1 0-2.5 7',
  compass: 'M12 2a10 10 0 1 1-.001 20A10 10 0 0 1 12 2m4 6-3 5-5 3 3-5z',
  help: 'M12 2a10 10 0 1 1-.001 20A10 10 0 0 1 12 2M9.3 9a2.7 2.7 0 1 1 4 2.4q-1.4.7-1.4 2.4M12 17h.01',
  map: 'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zm7-2v15m6-12v15',
  book: 'M6 4c-2 0-3 1-3 3v12a2 2 0 0 0 2 2h14V4H6zm-3 14q0-2 3-2h13M8 4v12m4-8h4',
  bag: 'M4 8h16v12H4zm4 0V5q0-2 2-2h4q2 0 2 2v3M4 13h16m-9-1v3h2v-3',
  aim: 'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 1-.001 16A8 8 0 0 1 12 4',
  clock: 'M12 2a10 10 0 1 1-.01 20A10 10 0 0 1 12 2m0 5v6l4 2',
  route:
    'M6 6v11m0-3q0-3 5-3t6-4M6 2a2 2 0 1 0 .001 4A2 2 0 0 0 6 2m0 15a2 2 0 1 0 .001 4A2 2 0 0 0 6 17M17 3a2 2 0 1 0 .001 4A2 2 0 0 0 17 3',
  signal: 'M3 13v-2m4 6V7m5 14V3m5 13V8m4 6v-4',
  tower:
    'M12 9v.01M12 9 7 21m5-12 5 12M9 16h6M8 12a5 5 0 0 1 0-7m8 0a5 5 0 0 1 0 7M5 15A9 9 0 0 1 5 2m14 0a9 9 0 0 1 0 13',
  play: 'M7 5l12 7-12 7V5Z',
  check: 'M4 13l5 5L20 6',
  pin: 'M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0zm-8-3a3 3 0 1 1-.001 6A3 3 0 0 1 12 7',
  save: 'M12 3v12M6 9l6 6 6-6M4 15v5h16v-5',
  write: 'M4 20l5-1L21 7l-4-4L5 15zm10-14 4 4M12 20h9',
  home: 'M3 10l9-8 9 8v11h-6v-8H9v8H3z',
  flag: 'M5 22V3m0 0c4-4 11 4 15 0v11c-5 4-11-4-15 0',
  walk: 'M14 3a1.6 1.6 0 1 1-.001 3.2A1.6 1.6 0 0 1 14 3m-8 9 3-4 4 .4 3 4 4 .6M12 9l-2 5 5 3 2 5m-7-8-2 4-4 2',
  chat: 'M3 5q0-2 2-2h14q2 0 2 2v11q0 2-2 2h-8l-6 4v-4q-2 0-2-2zm5 4h8m-8 4h5',
  file: 'M6 2h8l5 5v15H6zM14 2v6h5m-10 4h7m-7 4h5',
  star: 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z',
  mug: 'M4 7h14v6a7 7 0 0 1-14 0zm14 2h2a3 3 0 0 1 0 6h-2M7 3v1m4-1v1',
  motel: 'M3 5v15M21 20v-8H3v5h18M6 9h4M12 12V7h6a3 3 0 0 1 3 3v2',
  drop: 'M12 2S5 10 5 14a7 7 0 0 0 14 0c0-4-7-12-7-12Zm-3 12q.2 2 2 3',
  gas: 'M4 21V4a1 1 0 0 1 1-1h8v18m-11 0h13M4 10h9m0 3h2c4 0 0 6 4 6 3 0 2-5 2-10l-4-4m1 1v4h3',
  van: 'M2 18V6h13v12m0-10h4l3 5v5h-2M2 18h2m4 0h8M2 11h13m-8-5v5m-1 5a2 2 0 1 1-.001 4A2 2 0 0 1 6 16m12 0a2 2 0 1 1-.001 4A2 2 0 0 1 18 16',
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 20, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      style={style}
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.6 : 1.75}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Seal({ width = 45 }: { width?: number }) {
  return (
    <svg className="seal" width={width} height={width * 0.78} viewBox="0 0 80 62" aria-hidden="true">
      <path d="M7 38a33 33 0 1 1 66 0" fill="#c24a29" />
      <path d="M7 19h66M5 24h70M4 29h72M4 34h72" stroke="var(--paper)" strokeWidth="2" />
      <path
        d="M1 45l17-10 8 2 9-10 17 12 11-4 16 10H1Zm0 4h37l-15 5H5Zm43 0h35l-5 5H56ZM1 58h17l-6 4H1Zm61 0h17v4H68Z"
        fill="currentColor"
      />
    </svg>
  )
}

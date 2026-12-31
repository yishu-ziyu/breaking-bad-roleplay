import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(process.argv[2] || resolve(root, 'dist/episode'))
const compiled = await build({
  root,
  plugins: [react()],
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    write: false,
    emptyOutDir: false,
    cssCodeSplit: false,
    target: 'es2022',
    lib: { entry: 'src/crossroads/main.tsx', name: 'ABQ', formats: ['iife'] },
  },
})
const files = (Array.isArray(compiled) ? compiled : [compiled]).flatMap((r) => r.output)
const script = files.find((x) => x.type === 'chunk' && x.isEntry)?.code
const style = files.find((x) => x.type === 'asset' && x.fileName.endsWith('.css'))?.source
if (!script || !style || files.some((x) => x.type === 'chunk' && !x.isEntry))
  throw Error('Incomplete episode bundle')
const shell = await readFile(resolve(root, 'crossroads.html'), 'utf8')
const html = shell
  .replace(
    '<title>',
    () =>
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><style>${style}</style><title>`,
  )
  .replace(
    '<script type="module" src="/src/crossroads/main.tsx"></script>',
    () => '<script>' + script.replaceAll(/<\/script/gi, '<\\/script') + '</script>',
  )
await mkdir(out, { recursive: true })
const credits = [
  '《日落之前》  /  Before Dark',
  'An original parallel story built in ABQ Roleplay Lab.',
  'All scenery and foley are generated locally.',
  await readFile(resolve(root,'scripts/crossroads/CAST-NOTICES.txt'),'utf8'),
  '',
]
for (const dep of ['three', 'react', 'react-dom', 'scheduler']) {
  credits.push(dep, await readFile(resolve(root, 'node_modules', dep, 'LICENSE'), 'utf8'), '')
}
const notices = credits.join('\n')
await writeFile(resolve(out, 'Notices.txt'), notices)
await writeFile(resolve(out, 'index.html'), html + '\n<!--\n' + notices.replaceAll('-->', '--&gt;') + '\n-->\n')
console.log('Standalone episode', Buffer.byteLength(html), 'bytes')

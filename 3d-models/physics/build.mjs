import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const THREE = path.resolve(path.dirname(createRequire(import.meta.url).resolve('three')), '..')
const root = '../',
  info = ['manifest', 'latest'].map((n) => JSON.parse(fs.readFileSync(root + 'compare/' + n + '.json')).files)
const models = Object.assign({}, ...info)
const play = process.argv.includes('--play')
const folder =
  process.argv.includes('--dest') && process.argv[process.argv.indexOf('--dest') + 1]
    ? path.resolve(process.argv[process.argv.indexOf('--dest') + 1])
    : play
      ? 'offline/play'
      : 'offline'
const offline = process.argv.includes('--offline')
if (offline) fs.mkdirSync(play ? folder : folder + '/data', { recursive: true })
const embedded = []
const items = play
  ? Array.from('jngc', (k) => models[k].file)
  : [
      ...Object.values(models).map((m) => m.file),
      'motions/dots-verified/chatjip-v2r-run.glb',
      'motions/dots-verified/chatjip-v1-foldarms.glb',
    ]
const mapping = Object.fromEntries(items.map((v, i) => [v, 'm' + i]))
if (offline)
  for (const [file, k] of Object.entries(mapping)) {
    const content = fs.readFileSync(root + file)
    if (play) {
      embedded.push(
        '<script type="application/octet-stream" id="model-' +
          k +
          '">' +
          content.toString('base64') +
          '</script>',
      )
      continue
    }
    fs.writeFileSync(
      folder + '/data/' + k + '.js',
      'window.load' + k + '("' + content.toString('base64') + '");',
    )
  }
const wasm = THREE + '/examples/jsm/libs/basis/basis_transcoder.'
const js = fs.readFileSync(wasm + 'js').toString('base64'),
  bin = fs.readFileSync(wasm + 'wasm').toString('base64')
const licenses = [
  '../compare/MIT.txt',
  '../compare/KTX-LICENSES.txt',
  THREE + '/examples/jsm/libs/basis/README.md',
  '../compare/APACHE-2.0.txt',
]
  .map((f) => fs.readFileSync(f, 'utf8').trim())
  .join('\n\n')
const plugin = {
  name: 'inline-basis',
  setup(build) {
    build.onLoad({ filter: /KTX2Loader\.js$/ }, async ({ path }) => {
      let contents = fs
        .readFileSync(path, 'utf8')
        .replace(
          /const WASM_BIN_URL = .+;/,
          "const WASM_BIN_URL = 'data:application/wasm;base64," + bin + "';",
        )
        .replace(/const WASM_JS_URL = .+;/, "const WASM_JS_URL = 'data:text/javascript;base64," + js + "';")
      return { contents, loader: 'js' }
    })
  },
}
{
  const name = play ? 'play' : 'viewer'
  const res = await esbuild.build({
    absWorkingDir: process.cwd(),
    entryPoints: [name + '.js'],
    write: false,
    plugins: [plugin],
    minify: true,
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    define: { OFFLINE: String(offline), DATAFILES: JSON.stringify(mapping) },
  })
  const output =
    fs
      .readFileSync(play ? 'play-template.html' : name + '.html', 'utf8')
      .replace('</main>', () => '</main>' + embedded.join('\n'))
      .replace('/*SCRIPT*/', () => res.outputFiles[0].text.replaceAll('</script', '<\\/script')) +
    '\n<!--\n' +
    licenses.replaceAll('-->', '—>').replace(/[ \t]+$/gm, '') +
    '\n-->\n'
  fs.writeFileSync(
    play
      ? offline
        ? folder + '/play.html'
        : 'play.html'
      : offline
        ? folder + '/physics.html'
        : 'index.html',
    output.replaceAll('\t', '  ').replace(/[ \t]+$/gm, ''),
  )
}
console.log(offline ? 'Offline viewer' : 'Web viewer', items.length, 'assets')

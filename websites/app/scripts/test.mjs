// Runs the unit tests (`src/**/*.test.ts` and `netlify/**/*.test.ts`) with
// Node's built-in test runner. `*.dom.test.ts` files get a jsdom page first
// (scripts/test-dom.mjs), for tests that mount React hooks.
// esbuild (already a Vite dependency) bundles each test so the app's path
// aliases and `import.meta.env` resolve outside Vite; packages stay external
// and load from node_modules, except the ones listed in esmBuilds below.
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('..', import.meta.url))
const outdir = join(root, 'node_modules/.cache/scout-tests')

// The CommonJS builds of react-use, styled-components and the two emotion
// packages styled-components imports don't give Node 20 and 22 the named and
// default exports an ES module imports, so tests bundle their ES builds, the
// ones Vite uses.
const esmBuilds = {
  name: 'esm-builds',
  setup(build) {
    for (const name of [
      'react-use',
      'styled-components',
      '@emotion/stylis',
      '@emotion/unitless',
    ]) {
      const manifest = require.resolve(`${name}/package.json`)
      const entry = join(dirname(manifest), require(manifest).module)
      build.onResolve({ filter: new RegExp(`^${name}$`) }, () => ({
        path: entry,
      }))
    }
  },
}

const findTests = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return findTests(path)
    return entry.name.endsWith('.test.ts') ? [path] : []
  })

const entryPoints = ['src', 'netlify']
  .map((dir) => join(root, dir))
  .filter(existsSync)
  .flatMap(findTests)
if (entryPoints.length === 0) {
  console.log('No tests found.')
  process.exit(0)
}

rmSync(outdir, { recursive: true, force: true })
await build({
  plugins: [esmBuilds],
  entryPoints,
  outdir,
  outbase: root,
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  packages: 'external',
  tsconfig: join(root, 'tsconfig.json'),
  logLevel: 'warning',
  define: {
    'import.meta.env': JSON.stringify({
      REACT_APP_DAPPLOOKER_API_KEY: 'test',
      // The notification client's tests run it as built with the service on.
      REACT_APP_NOTIFY_ENABLED: 'true',
      REACT_APP_SUBGRAPH_GNOSIS_ENDPOINT: 'http://localhost/graphql',
      REACT_APP_SUBGRAPH_KLEROS_DISPLAY_GNOSIS_ENDPOINT:
        'http://localhost/graphql',
    }),
  },
})

const bundled = (entry) =>
  join(outdir, relative(root, entry).replace(/\.ts$/, '.mjs'))
const isDom = (entry) => entry.endsWith('.dom.test.ts')
const runs = [
  [[], entryPoints.filter((entry) => !isDom(entry))],
  [['--import', join(root, 'scripts/test-dom.mjs')], entryPoints.filter(isDom)],
]
let failed = false
for (const [flags, entries] of runs) {
  if (entries.length === 0) continue
  const { status } = spawnSync(
    process.execPath,
    [...flags, '--test', ...entries.map(bundled)],
    { stdio: 'inherit', cwd: root },
  )
  failed ||= status !== 0
}
process.exit(failed ? 1 : 0)

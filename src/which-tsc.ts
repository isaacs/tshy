// find the location of the tsc binary
// This is necessary because pnpm install trees don't expose binaries
// of meta-deps, and it's nicer to not require that the tshy user has
// a dep on typescript directly if they don't need it otherwise.
// However, if they DO have a direct dep on typescript, then load the
// tsc from their local node_modules/.bin/tsc location.
import { resolveImport } from 'resolve-import/resolve-import-async'
import { fileURLToPath } from 'url'

const pj = 'typescript/package.json'

// use theirs if possible, otherwise use tshy's
const resolved = await resolveImport(pj, process.cwd() + '/x').catch(() =>
  resolveImport(pj, import.meta.url),
)

export default fileURLToPath(new URL('./bin/tsc', resolved))

// find the location of the tsc binary
// This is necessary because pnpm install trees don't expose binaries
// of meta-deps, and it's nicer to not require that the tshy user has
// a dep on typescript directly if they don't need it otherwise.
// However, if they DO have a direct dep on typescript, then load the
// tsc from their local node_modules/typescript/bin/tsc location.
// The tshy.typescript config can name another package to use.
import { resolveImport } from 'resolve-import/resolve-import-async'
import { fileURLToPath } from 'url'
import config from './config.js'
import fail from './fail.js'

const { typescript = 'typescript' } = config
const pj = `${typescript}/package.json`

const resolved = await resolveImport(pj, process.cwd() + '/x').catch(
  (er: Error) => {
    // tshy only ships the default
    if (typescript === 'typescript') {
      return resolveImport(pj, import.meta.url)
    }
    fail(`could not find the tshy.typescript package: ${typescript}`, er)
    return process.exit(1)
  },
)

export default fileURLToPath(new URL('./bin/tsc', resolved))

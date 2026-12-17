import chalk from 'chalk'
import { linkSync, mkdirSync, renameSync } from 'node:fs'
import { dirname } from 'node:path'
import { relative, resolve } from 'node:path/posix'
import config from './config.js'
import * as console from './console.js'
import polyfills from './polyfills.js'
import setFolderDialect from './set-folder-dialect.js'
import sources from './sources.js'
import './tsconfig.js'

const { commonjsDialects = [] } = config

// don't actually do a build, just link files into places.
export const buildLiveCommonJS = () => {
  for (const d of ['commonjs', ...commonjsDialects]) {
    const pfn = d === 'commonjs' ? 'cjs' : `commonjs-${d}`
    const dist = d === 'commonjs' ? 'commonjs' : `commonjs/${d}`
    const pf = polyfills.get(pfn)
    console.debug(chalk.cyan.dim('linking ' + dist))
    for (const s of sources) {
      const source = s.substring('./src/'.length)
      const target = resolve(`.tshy-build/${dist}/${source}`)
      mkdirSync(dirname(target), { recursive: true })
      linkSync(s, target)
    }
    // put the link to the override in the place of the original
    for (const [override, orig] of pf?.map.entries() ?? []) {
      renameSync(
        resolve(`.tshy-build/${dist}`, relative('src', override)),
        resolve(`.tshy-build/${dist}`, relative('src', orig)),
      )
    }
    console.error(chalk.cyan.bold('linked commonjs'))
  }
  setFolderDialect('.tshy-build/commonjs', 'commonjs')
}

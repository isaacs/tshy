import chalk from 'chalk'
import config from './config.js'
import { syncContentSync } from 'sync-content'
import bins from './bins.js'
import { buildCommonJS } from './build-commonjs.js'
import { buildESM } from './build-esm.js'
import cleanBuildTmp from './clean-build-tmp.js'
import * as console from './console.js'
import dialects from './dialects.js'
import pkg from './package.js'
import publishSrc from './publish-src.js'
import {
  link as linkSelfDep,
  unlink as unlinkSelfDep,
} from './self-link.js'
import './tsconfig.js'
import {
  link as linkImports,
  save as saveImports,
  unlink as unlinkImports,
} from './unbuilt-imports.js'
import writePackage from './write-package.js'
import { buildLiveESM } from './build-live-esm.js'
import { buildLiveCommonJS } from './build-live-commonjs.js'

export default async () => {
  await cleanBuildTmp()

  linkSelfDep(pkg, 'src')
  await linkImports(pkg, 'src')
  const liveDev =
    config.liveDev &&
    process.env.npm_command !== 'publish' &&
    process.env.npm_command !== 'pack'
  const esm = liveDev ? buildLiveESM : buildESM
  const commonjs = liveDev ? buildLiveCommonJS : buildCommonJS
  if (dialects.includes('esm')) esm()
  if (dialects.includes('commonjs')) commonjs()
  await unlinkImports(pkg, 'src')
  unlinkSelfDep(pkg, 'src')

  console.debug(chalk.cyan.dim('moving to ./dist'))
  syncContentSync('.tshy-build', 'dist')
  console.debug(chalk.cyan.dim('cleaning build temp dir'))

  await cleanBuildTmp()

  linkSelfDep(pkg, 'dist')

  if (pkg.imports) {
    console.debug('linking package imports', pkg.imports)
    if (dialects.includes('commonjs'))
      await linkImports(pkg, 'dist/commonjs', true)
    if (dialects.includes('esm')) await linkImports(pkg, 'dist/esm', true)
    if (saveImports('dist/.tshy-link-imports.mjs')) {
      const scripts = (pkg.scripts || {}) as Record<string, string>
      scripts.preinstall =
        'node -e "import(process.argv[1]).catch(()=>{})" ' +
        'dist/.tshy-link-imports.mjs'
      pkg.scripts = scripts
    }
  }

  console.debug(chalk.cyan.dim('chmod bins'))
  bins()
  console.debug(chalk.cyan.dim('write package.json'))
  publishSrc(pkg, config.exclude)
  writePackage()
}

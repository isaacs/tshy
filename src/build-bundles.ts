// build the tshy.bundle exports with rolldown, from the built JavaScript
// in .tshy-build, so that a failed bundle leaves dist as it was.
import chalk from 'chalk'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { resolveImport } from 'resolve-import/resolve-import-async'
import type { Bundle } from './bundles.js'
import config from './config.js'
import * as console from './console.js'
import dialects from './dialects.js'
import { bundles } from './exports.js'
import fail from './fail.js'
import pkg from './package.js'
import { resolveExport } from './resolve-export.js'
import {
  link as linkImports,
  unlink as unlinkImports,
} from './unbuilt-imports.js'

// Use the rolldown of the project if it has one, like which-tsc does.
const loadRolldown = async (): Promise<typeof import('rolldown')> =>
  import(
    String(
      await resolveImport('rolldown', process.cwd() + '/x').catch(() =>
        resolveImport('rolldown', import.meta.url),
      ),
    )
  )

// the exports name files in dist, but the build is still in .tshy-build
const inBuild = (f: string) => f.replace(/^\.\/dist\//, './.tshy-build/')

// Load the source map that tsc made for each file, so that the map of
// the bundle points to the TypeScript files in src. The comment names
// the map, because the map of an override file keeps the name that tsc
// gave it. A file with no map, such as a dependency, gets the default
// load.
export const sourceMaps = {
  name: 'tshy-source-maps',
  async load(id: string) {
    try {
      const code = await readFile(id, 'utf8')
      const url = /^\/\/# sourceMappingURL=(\S+)\s*$/m.exec(code)?.[1]
      const file = resolve(dirname(id), url as string)
      const map = JSON.parse(await readFile(file, 'utf8')) as {
        sources: string[]
      }
      map.sources = map.sources.map(s => resolve(dirname(id), s))
      return { code, map }
    } catch {
      return null
    }
  },
}

// Resolve an import of this package by name to the new build. The
// package.json exports are not written yet, and the files that they
// name in dist are from the build before this one.
export const selfImports = ({ dialect, platform }: Bundle) => ({
  name: 'tshy-self-imports',
  resolveId(source: string, _: unknown, { kind }: { kind: string }) {
    const { name } = pkg
    if (source !== name && !source.startsWith(`${name}/`)) return null
    const sub = `.${source.substring(name.length)}`
    // an import of a bundle gets the module that the bundle is made from
    const b = config.bundle?.[sub as '.']
    const key = typeof b === 'object' ? b.input : (b ?? sub)
    const target = resolveExport(pkg.exports?.[key], [
      ...(dialect ? [dialect] : []),
      kind === 'require-call' ? 'require' : 'import',
      platform,
    ])
    return target ? resolve(inBuild(target)) : null
  },
})

export default async () => {
  if (!bundles.length) return
  const peers = Object.keys(pkg.peerDependencies ?? {})
  // the import links of the dialect folders, as dist has them
  const dirs = dialects.map(d => `.tshy-build/${d}`)
  let failure: Error | undefined = undefined
  try {
    for (const d of dirs) await linkImports(pkg, d)
    const { build } = await loadRolldown()
    for (const b of bundles) {
      const { file, format, dialect, platform, minify } = b
      const external = [...peers, ...b.external]
      console.debug(chalk.cyan.dim('bundling'), file)
      await build({
        input: inBuild(b.input),
        platform,
        external: id =>
          external.some(e => id === e || id.startsWith(`${e}/`)),
        plugins: [selfImports(b), sourceMaps],
        // rolldown adds these to the default conditions of the platform
        resolve: dialect ? { conditionNames: [dialect] } : undefined,
        logLevel: 'silent',
        output: {
          file: inBuild(file),
          format,
          exports: 'named',
          minify,
          sourcemap: true,
        },
      })
      console.error(chalk.cyan.bold('bundled ' + file))
    }
  } catch (er) {
    failure = er as Error
  }
  for (const d of dirs) await unlinkImports(pkg, d)
  if (failure) {
    fail('bundle failed', failure)
    process.exit(1)
  }
}

// make the exports for the tshy.bundle config, and the list of the
// bundles that rolldown has to build for them.
import { extname } from 'node:path/posix'
import type { ConditionalValue } from 'resolve-import'
import type { TshyBundle, TshyConfig } from './types.js'

export type Bundle = {
  input: string
  file: string
  format: 'esm' | 'cjs'
  // the custom dialect of the target, if it is not the default build
  dialect?: string
  platform: Exclude<TshyBundle['platform'], undefined>
  minify: boolean
  // dependencies that the bundle imports, and does not include
  external: string[]
}

/**
 * The name of the bundle file, with no extension. It comes from the key
 * of the bundle, so that two bundles of the same input are different
 * files. The suffix keeps it apart from the files that tsc makes.
 */
export const bundleName = (sub: string, minify: boolean) =>
  (sub === '.' ? 'index' : sub.substring(2)) +
  (minify ? '.min' : '.bundle')

const formats: Record<string, Bundle['format']> = {
  import: 'esm',
  'module-sync': 'esm',
  require: 'cjs',
}

/**
 * Add an export to `e` for each entry in `tshy.bundle`. It is a copy of
 * the input export, where each built JavaScript target is the bundle file
 * in the folder of the dialect. Returns the bundles to build, one for each target.
 *
 * A liveDev build has no built JavaScript, so the export is the same as
 * the input export, and there are no bundles to build.
 */
export const getBundles = (
  c: TshyConfig,
  e: Record<string, ConditionalValue>,
  liveDev: boolean,
): Bundle[] => {
  const bundles = new Map<string, Bundle>()
  const {
    platform: p = 'node',
    minify: m = true,
    external: x = [],
    ...subs
  } = c.bundle ?? {}
  for (const [sub, b] of Object.entries(subs)) {
    const {
      input,
      platform = p,
      minify = m,
      external = x,
    } = typeof b === 'string' ? { input: b } : b
    const exp = e[input]
    // an input that no selected dialect builds has no export
    if (exp === undefined) continue
    if (liveDev) {
      e[sub] = exp
      continue
    }
    const walk = (
      v: ConditionalValue,
      format?: Bundle['format'],
      dialect?: string,
    ): ConditionalValue => {
      if (!v || typeof v !== 'object') return v
      if (Array.isArray(v)) return v.map(v => walk(v, format, dialect))
      return Object.fromEntries(
        Object.entries(v).map(([k, t]) => {
          if (k !== 'default' || typeof t !== 'string' || !format) {
            // a condition inside import or require is a custom dialect
            return [k, format ? walk(t, format, k) : walk(t, formats[k])]
          }
          const dir = format === 'esm' ? 'esm' : 'commonjs'
          const file =
            `./dist/${dir}/${dialect ? `${dialect}/` : ''}` +
            `${bundleName(sub, minify)}${extname(t)}`
          bundles.set(file, {
            input: t,
            file,
            format,
            dialect,
            platform,
            minify,
            external,
          })
          return [k, file]
        }),
      )
    }
    e[sub] = walk(exp)
  }
  return [...bundles.values()]
}

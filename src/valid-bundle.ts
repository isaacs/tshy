import { bundleName } from './bundles.js'
import fail from './fail.js'
import type { TshyConfig, TshyExport } from './types.js'

const platforms = ['node', 'browser', 'neutral']

const isRecord = (e: unknown): e is Record<string, unknown> =>
  !!e && typeof e === 'object' && !Array.isArray(e)

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const invalid = (message: string) => {
  fail(message)
  return process.exit(1)
}

// the options that are valid in tshy.bundle, and in each of its entries
const validOptions = (where: string, v: Record<string, unknown>) => {
  const { platform, minify, external } = v
  if (platform !== undefined && !platforms.includes(platform as string)) {
    return invalid(
      `${where} platform must be one of ` +
        `${platforms.join(', ')}, got: ${JSON.stringify(platform)}`,
    )
  }
  if (minify !== undefined && typeof minify !== 'boolean') {
    return invalid(
      `${where} minify must be a boolean value if ` +
        `specified, got: ${JSON.stringify(minify)}`,
    )
  }
  if (
    external !== undefined &&
    !(
      Array.isArray(external) && external.every(e => typeof e === 'string')
    )
  ) {
    return invalid(
      `${where} external must be an array of strings if ` +
        `specified, got: ${JSON.stringify(external)}`,
    )
  }
  return true
}

export default (
  b: unknown,
  exports: Record<string, TshyExport>,
  sources: Set<string>,
): b is TshyConfig['bundle'] => {
  if (b === undefined) return true
  if (!isRecord(b)) {
    return invalid(
      `tshy.bundle must be an object if specified, got: ` +
        JSON.stringify(b),
    )
  }
  const { platform, minify, external, ...subs } = b
  if (!validOptions('tshy.bundle', { platform, minify, external })) {
    return false
  }
  const names = new Map<string, string>()
  for (const [sub, v] of Object.entries(subs)) {
    if (sub !== '.' && !sub.startsWith('./')) {
      return invalid(
        `tshy.bundle key must be "platform", "minify", "external", ` +
          `".", or start with "./", got: ${sub}`,
      )
    }
    if (sub in exports) {
      return invalid(`tshy.bundle key must not be in tshy.exports: ${sub}`)
    }
    const entry = isRecord(v) ? v : { input: v }
    const { input } = entry
    const src = typeof input === 'string' ? exports[input] : undefined
    if (typeof src !== 'string' || !src.startsWith('./src/')) {
      return invalid(
        `tshy.bundle ${sub} input must be a key in tshy.exports ` +
          `that tshy builds from ./src, got: ${JSON.stringify(input)}`,
      )
    }
    if (!validOptions(`tshy.bundle ${sub}`, entry)) return false
    const name = bundleName(
      sub,
      (entry.minify ?? minify ?? true) as boolean,
    )
    const other = names.get(name)
    if (other) {
      return invalid(
        `tshy.bundle ${other} and ${sub} have the same bundle file ` +
          `name: ${name}.js`,
      )
    }
    names.set(name, sub)
    const built = new RegExp(`^\\./src/${escape(name)}\\.[cm]?[jt]sx?$`)
    const clash = [...sources].find(s => built.test(s))
    if (clash) {
      return invalid(
        `tshy.bundle ${sub} has the same bundle file name as the ` +
          `build of ${clash}`,
      )
    }
  }
  return true
}

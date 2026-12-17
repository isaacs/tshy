import fail from './fail.js'
import type { TshyConfig } from './types.js'

export default (t: unknown): t is TshyConfig['typescript'] => {
  if (t === undefined || (typeof t === 'string' && t)) return true
  fail(
    `tshy.typescript must be a package name if defined, ` +
      `got: ${JSON.stringify(t)}`,
  )
  return process.exit(1)
}

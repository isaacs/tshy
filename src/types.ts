import type {
  ConditionalValue,
  ExportsSubpaths,
  Imports,
} from 'resolve-import'

export type TshyConfigMaybeGlobExports = {
  exports?: string | string[] | Record<string, TshyExport>
  dialects?: Dialect[]
  selfLink?: boolean
  main?: boolean
  module?: boolean
  commonjsDialects?: string[]
  esmDialects?: string[]
  sourceDialects?: string[]
  project?: string
  typescript?: string
  exclude?: string[]
  liveDev?: boolean
  moduleSync?: boolean
  bundle?: TshyBundleConfig
}

export type TshyBundleOptions = {
  platform?: 'node' | 'browser' | 'neutral'
  minify?: boolean
  external?: string[]
}

export type TshyBundle = TshyBundleOptions & { input: string }

// The options at the top level are the defaults for each entry. An
// entry key is an export subpath, so it is not the name of an option.
export type TshyBundleConfig = TshyBundleOptions & {
  '.'?: string | TshyBundle
  [k: `./${string}`]: string | TshyBundle
}

export type TshyConfig = TshyConfigMaybeGlobExports & {
  exports?: Record<string, TshyExport>
}

export type Dialect = 'commonjs' | 'esm'

export type ExportDetail = {
  default: string
  [k: string]: string
}

export type TshyExport = ConditionalValue

export type Package = {
  name: string
  version: string
  main?: string
  types?: string
  type?: 'module' | 'commonjs'
  sideEffects?: boolean | string[]
  bin?: string | Record<string, string>
  exports?: ExportsSubpaths
  tshy?: TshyConfigMaybeGlobExports
  imports?: Imports
  peerDependencies?: Record<string, string>
  [k: string]: unknown
}

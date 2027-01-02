import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { assert, mockImport, spy, test, testdir } from 'ubqtest'
import type { Bundle } from '../src/bundles.js'
import type { Package, TshyConfig } from '../src/types.js'
import type { MockList } from './helpers/index.js'
import { capture, chdir, takeArgs } from './helpers/index.js'

const bundle = (b: Partial<Bundle> = {}): Bundle => ({
  input: './dist/esm/index.js',
  file: './dist/esm/index.min.js',
  format: 'esm',
  platform: 'node',
  minify: true,
  external: [],
  ...b,
})

const load = async (
  bundles: Bundle[],
  {
    pkg = {},
    config = {},
    resolveImport,
  }: {
    pkg?: Partial<Package>
    config?: TshyConfig
    resolveImport?: (...a: any[]) => Promise<URL | string>
  } = {},
) => {
  const fail = spy((_: string, __?: Error) => {})
  const p = { name: 'pkg', version: '1.0.0', ...pkg }
  const ri: MockList = resolveImport
    ? [
        [
          () => import('resolve-import/resolve-import-async'),
          { resolveImport },
        ],
      ]
    : []
  const mocks: MockList = [
    ...ri,
    [() => import('../src/exports.js'), { bundles }],
    [() => import('../src/config.js'), { default: config }],
    [() => import('../src/dialects.js'), { default: ['esm'] }],
    [() => import('../src/package.js'), { default: p }],
    [() => import('../src/fail.js'), { default: fail }],
    [
      () => import('../src/console.js'),
      { error: () => {}, debug: () => {} },
    ],
  ]
  const mod = (await mockImport(
    () => import('../src/build-bundles.js'),
    mocks,
  )) as typeof import('../src/build-bundles.js')
  return { ...mod, fails: () => takeArgs(fail) }
}

const map = (file: string, source: string) =>
  JSON.stringify({
    version: 3,
    file,
    sourceRoot: '',
    sources: [source],
    names: [],
    mappings: 'AAAA',
  })

const sources = (f: string): string[] =>
  JSON.parse(readFileSync(f, 'utf8')).sources

const importFile = (f: string) => import(String(pathToFileURL(resolve(f))))

test('no bundles, does not load rolldown', async () => {
  const resolveImport = spy(async () => '')
  const { default: buildBundles } = await load([], { resolveImport })
  await buildBundles()
  assert.deepEqual(takeArgs(resolveImport), [])
})

test('build bundles with source maps that point to src', async () => {
  const dir = testdir({
    '.tshy-build': {
      esm: {
        'package.json': '{"type":"module"}',
        'index.js': `import { dep } from './dep.js'
import { fill } from './fill.js'
import { nomap } from './nomap.js'
export const longName = () => dep() + fill + nomap
//# sourceMappingURL=index.js.map
`,
        'index.js.map': map('index.js', '../../src/index.ts'),
        'dep.js': `export const dep = () => 'dep'
//# sourceMappingURL=dep.js.map
`,
        'dep.js.map': map('dep.js', '../../src/dep.ts'),
        // an override file has the map of the file that tsc made
        'fill.js': `export const fill = 'fill'
//# sourceMappingURL=fill-deno.mjs.map
`,
        'fill-deno.mjs.map': map(
          'fill-deno.mjs',
          '../../src/fill-deno.mts',
        ),
        'nomap.js': `export const nomap = 'nomap'\n`,
      },
    },
  })
  chdir(dir)
  const { default: buildBundles, fails } = await load([
    bundle(),
    bundle({
      file: './dist/esm/index.deno.cjs',
      format: 'cjs',
      dialect: 'deno',
      minify: false,
    }),
  ])
  await buildBundles()
  assert.deepEqual(fails(), [])
  assert.equal(existsSync('dist'), false, 'dist is not written')

  const min = await importFile('.tshy-build/esm/index.min.js')
  assert.equal(min.longName(), 'depfillnomap')
  const code = readFileSync('.tshy-build/esm/index.min.js', 'utf8')
  assert.equal(code.includes('longName ='), false, 'minified')
  assert.deepEqual(sources('.tshy-build/esm/index.min.js.map'), [
    '../../src/dep.ts',
    '../../src/fill-deno.mts',
    'nomap.js',
  ])

  const cjs = readFileSync('.tshy-build/esm/index.deno.cjs', 'utf8')
  assert.equal(cjs.includes('longName ='), true, 'not minified')
  assert.match(cjs, /exports\.longName = longName/)
})

test('package imports, self imports, and externals', async () => {
  const dep = (name: string) => ({
    'package.json': JSON.stringify({ name, type: 'module' }),
    'index.js': `export default '${name}'\n`,
  })
  const dir = testdir({
    node_modules: { dep: dep('dep'), peer: dep('peer'), ext: dep('ext') },
    lib: { 'vendor.mjs': `export const vendor = 'vendor'\n` },
    // the build before this one
    dist: { esm: { 'other.js': `export const other = 'old'\n` } },
    '.tshy-build': {
      commonjs: {
        'package.json': '{"type":"commonjs"}',
        'other.js': `exports.other = 'required'\n`,
      },
      esm: {
        'package.json': JSON.stringify({
          type: 'module',
          imports: {
            '#built': './built.js',
            '#vendor': './lib/vendor.mjs',
          },
        }),
        'index.js': `import { built } from '#built'
import { vendor } from '#vendor'
import { other } from 'pkg/other'
import { other as min } from 'pkg/other/min'
import dep from 'dep'
import peer from 'peer'
import ext from 'ext/index.js'
import nope from 'pkg/nope'
export const all = [built, vendor, other, min, dep, peer, ext, nope]
export const req = () => require('pkg/other')
`,
        'built.js': `export const built = 'built'\n`,
        'other.js': `export const other = 'new'\n`,
        deno: { 'other.js': `export const other = 'deno'\n` },
      },
    },
  })
  chdir(dir)
  const other = {
    import: {
      deno: { default: './dist/esm/deno/other.js' },
      default: './dist/esm/other.js',
    },
    require: { default: './dist/commonjs/other.js' },
  }
  const { default: buildBundles, fails } = await load(
    [
      bundle({ external: ['ext'], minify: false }),
      bundle({
        file: './dist/esm/deno/index.min.js',
        dialect: 'deno',
        external: ['ext'],
      }),
    ],
    {
      pkg: {
        peerDependencies: { peer: '1' },
        imports: {
          '#built': './src/built.ts',
          '#vendor': './lib/vendor.mjs',
        },
        exports: { './other': other, './other/min': other },
      },
      config: { bundle: { './other/min': { input: './other' } } },
    },
  )
  await buildBundles()
  assert.deepEqual(fails(), [])
  assert.equal(existsSync('.tshy-build/esm/lib'), false, 'links removed')

  const code = readFileSync('.tshy-build/esm/index.min.js', 'utf8')
  assert.match(code, /from "peer"/)
  assert.match(code, /from "ext\/index.js"/)
  // not resolved, so rolldown does not include it
  assert.match(code, /from "pkg\/nope"/)
  assert.match(code, /"built"/)
  assert.match(code, /"vendor"/)
  assert.match(code, /"dep"/)
  assert.match(code, /"new"/)
  assert.equal(code.includes('"old"'), false)
  // require() gets the require condition
  assert.match(code, /"required"/)

  const deno = readFileSync('.tshy-build/esm/deno/index.min.js', 'utf8')
  assert.match(deno, /`deno`/)
})

test('commonjs bundle of an entry that its own modules require', async () => {
  const dir = testdir({
    '.tshy-build': {
      commonjs: {
        'package.json': '{"type":"commonjs"}',
        'index.js': `"use strict"
Object.defineProperty(exports, "__esModule", { value: true })
exports.one = void 0
const dep_js_1 = require("./dep.js")
const one = () => (0, dep_js_1.two)() - 1
exports.one = one
exports.default = 'default'
`,
        'dep.js': `"use strict"
Object.defineProperty(exports, "__esModule", { value: true })
exports.two = void 0
const index_js_1 = require("./index.js")
const two = () => typeof index_js_1.one === 'function' ? 2 : 0
exports.two = two
`,
      },
    },
  })
  chdir(dir)
  const { default: buildBundles, fails } = await load([
    bundle({
      input: './dist/commonjs/index.js',
      file: './dist/commonjs/index.min.js',
      format: 'cjs',
    }),
  ])
  await buildBundles()
  assert.deepEqual(fails(), [])
  const req = createRequire(import.meta.url)
  const min = req(resolve('.tshy-build/commonjs/index.min.js'))
  assert.equal(min.__esModule, true)
  assert.equal(min.one(), 1)
  assert.equal(min.default, 'default')
})

test('use the rolldown of tshy, fail if the build fails', async () => {
  const dir = testdir({
    'rolldown.mjs': `export const build = async o => {
  throw new Error('nope: ' + JSON.stringify(o.resolve))
}
`,
  })
  const exits = capture(process, 'exit', () => {})
  const rolldown = pathToFileURL(resolve(dir, 'rolldown.mjs'))
  const resolveImport = spy(async (_: string, from: string) => {
    if (from.startsWith(process.cwd())) throw new Error('not in project')
    return rolldown
  })
  const { default: buildBundles, fails } = await load(
    [bundle({ dialect: 'deno' })],
    { resolveImport },
  )
  await buildBundles()
  assert.equal(resolveImport.calls.length, 2)
  const [[msg, er]] = fails()
  assert.equal(msg, 'bundle failed')
  assert.equal(er.message, 'nope: {"conditionNames":["deno"]}')
  assert.deepEqual(exits(), [[1]])
})

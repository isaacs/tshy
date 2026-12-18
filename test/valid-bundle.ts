import { any, assert, mockImport, spy, test } from 'ubqtest'
import { capture, takeArgs } from './helpers/index.js'

const exports = {
  './package.json': './package.json',
  './raw': './src/index.ts',
  './ext': { import: './lib/ext.mjs' },
}

const sources = new Set([
  './src/index.ts',
  './src/taken.min.ts',
  './src/taken.bundle.mts',
])

test('validate the bundle config', async () => {
  const exits = capture(process, 'exit', () => false)
  const mf = spy((_: string) => {})
  const { default: validBundle } = (await mockImport(
    () => import('../src/valid-bundle.js'),
    [[() => import('../src/fail.js'), { default: mf }]],
  )) as typeof import('../src/valid-bundle.js')

  for (const ok of [
    undefined,
    {},
    { '.': './raw' },
    { './min': { input: './raw' } },
    { '.': { input: './raw', platform: 'browser', minify: false } },
    { '.': { input: './raw', external: [] } },
    { '.': './raw', './dev': { input: './raw', minify: false } },
    { '.': './raw', './index': { input: './raw', minify: false } },
    { platform: 'browser', minify: false, external: ['dep'] },
    { minify: true, '.': { input: './raw', minify: false } },
    { '.': { input: './raw', external: ['dep', '@scope/dep'] } },
  ]) {
    assert.equal(validBundle(ok, exports, sources), true)
    assert.deepEqual(takeArgs(mf), [])
    assert.deepEqual(exits(), [])
  }

  for (const bad of [
    false,
    ['./raw'],
    { min: './raw' },
    { './raw': './raw' },
    { '.': './nope' },
    { '.': './ext' },
    { '.': './package.json' },
    { '.': {} },
    { '.': { input: 1 } },
    { '.': { input: './raw', platform: 'deno' } },
    { '.': { input: './raw', minify: 'yes' } },
    { '.': { input: './raw', external: 'dep' } },
    { platform: 'deno', '.': './raw' },
    { minify: 'yes', '.': './raw' },
    { external: 'dep', '.': './raw' },
    { input: './raw' },
    { '.': './raw', './index': './raw' },
    { './taken': './raw' },
    { minify: false, './taken': './raw' },
    { '.': { input: './raw', external: ['dep', 1] } },
  ]) {
    assert.equal(
      validBundle(bad, exports, sources),
      false,
      JSON.stringify(bad),
    )
    assert.match(takeArgs(mf), [[any.string]])
    assert.deepEqual(exits(), [[1]])
  }
})

import type { ConditionalValue } from 'resolve-import'
import { assert, test } from 'ubqtest'
import { getBundles } from '../src/bundles.js'

// order is relevant in the exports objects
const ordered = (v: unknown) => JSON.stringify(v, null, 2)

const getExports = (): Record<string, ConditionalValue> => {
  const imp = {
    deno: {
      source: './src/index.ts',
      types: './dist/esm/deno/index.d.ts',
      default: './dist/esm/deno/index.js',
    },
    source: './src/index.ts',
    types: './dist/esm/index.d.ts',
    default: './dist/esm/index.js',
  }
  return {
    './package.json': './package.json',
    './raw': {
      'module-sync': imp,
      import: imp,
      require: {
        types: './dist/commonjs/index.d.ts',
        default: './dist/commonjs/index.js',
      },
    },
    './mod': {
      import: [
        { types: './dist/esm/mod.d.mts', default: './dist/esm/mod.mjs' },
        null,
      ],
    },
  }
}

test('add the exports and list the bundles', () => {
  const e = getExports()
  const bundles = getBundles(
    {
      bundle: {
        '.': './raw',
        './mod/min': {
          input: './mod',
          platform: 'browser',
          minify: false,
          external: ['dep'],
        },
        './not-built': './no-export-for-this',
      },
    },
    e,
    false,
  )
  assert.snapshot(ordered(e))
  assert.snapshot(bundles)
  // the input exports do not change
  const { '.': _, './mod/min': __, ...rest } = e
  assert.deepEqual(rest, getExports())
})

test('top level options are the defaults of each entry', () => {
  const bundles = getBundles(
    {
      bundle: {
        platform: 'browser',
        minify: false,
        external: ['dep'],
        './min': './a',
        './dev/a': {
          input: './a',
          platform: 'neutral',
          minify: true,
          external: [],
        },
      },
    },
    {
      './a': { import: { default: './dist/esm/a.js' } },
    },
    false,
  )
  assert.snapshot(bundles)
})

test('no bundle config', () => {
  const e = getExports()
  assert.deepEqual(getBundles({}, e, false), [])
  assert.deepEqual(e, getExports())
})

test('liveDev copies the input export, and builds nothing', () => {
  const e = getExports()
  assert.deepEqual(getBundles({ bundle: { '.': './raw' } }, e, true), [])
  assert.deepEqual(e, { ...getExports(), '.': getExports()['./raw'] })
})

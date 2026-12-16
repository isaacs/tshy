import { inspect } from 'node:util'
import { assert, mockImport, test } from 'ubqtest'

test('find the polyfills of each dialect', async () => {
  const polyfills = await mockImport(
    () => import('../src/polyfills.js'),
    [
      [
        () => import('../src/package.js'),
        {
          default: {
            tshy: {
              esmDialects: ['deno', 'none-found'],
              commonjsDialects: ['blah'],
            },
          },
        },
      ],
      [
        () => import('../src/sources.js'),
        {
          default: new Set([
            './src/foo.ts',
            './src/foo-cjs.cts',
            './src/foo-blah.cts',
            './src/foo-deno.mts',
            './src/no-poly.ts',
            './src/no-poly.cts',
            './src/no-poly.mts',
            './src/jsx.tsx',
            './src/jsx-cjs.cts',
            './src/poly-without-target-cjs.cts',
          ]),
        },
      ],
    ],
  )

  assert.match(
    polyfills.default,
    new Map([
      [
        'cjs',
        {
          map: new Map([
            ['./src/foo-cjs.cts', './src/foo.ts'],
            ['./src/jsx-cjs.cts', './src/jsx.tsx'],
          ]),
        },
      ],
      [
        'esm-deno',
        {
          map: new Map([['./src/foo-deno.mts', './src/foo.ts']]),
        },
      ],
      [
        'commonjs-blah',
        {
          map: new Map([['./src/foo-blah.cts', './src/foo.ts']]),
        },
      ],
    ]),
  )

  assert.snapshot(inspect(polyfills.default))
})

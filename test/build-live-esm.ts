import { readdirSync } from 'fs'
import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir, freshSources } from './helpers/index.js'

type Out = string | Out[]
const output = (dir = '.tshy-build/esm'): Out[] => {
  return readdirSync(dir, { withFileTypes: true })
    .sort(({ name: a }, { name: b }) => a.localeCompare(b, 'en'))
    .map((f): Out =>
      f.isDirectory() ? [f.name, output(`${dir}/${f.name}`)] : f.name,
    )
}

test('esm live dev build', async () => {
  chdir(
    testdir({
      'package.json': JSON.stringify({
        tshy: {
          esmDialects: ['blah', 'no-overrides'],
          exports: {
            '.': './src/index.ts',
            './blah': './src/blah.ts',
          },
        },
      }),
      src: {
        'index.ts': '',
        'blah.ts': '',
        'blah-blah.mts': '',
        'blah-cjs.cts': '',
      },
    }),
  )
  const { buildLiveESM } = await mockImport(
    () => import('../src/build-live-esm.js'),
    [
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
    ],
  )
  buildLiveESM()
  assert.snapshot(output())
})

import { readdirSync, readFileSync } from 'fs'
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
        'blah.ts': 'base',
        'blah-blah.mts': 'blah override',
        'blah-cjs.cts': '',
        'blah-esm.mts': 'esm override',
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
  // the override is in the place of the original
  const read = (f: string) => readFileSync(f, 'utf8')
  const dir = '.tshy-build/esm'
  assert.equal(read(`${dir}/blah.ts`), 'esm override')
  assert.equal(read(`${dir}/blah/blah.ts`), 'blah override')
  assert.equal(read(`${dir}/no-overrides/blah.ts`), 'base')
  assert.equal(read('src/blah.ts'), 'base')
})

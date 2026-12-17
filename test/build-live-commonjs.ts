import { readdirSync, readFileSync } from 'fs'
import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir, freshSources } from './helpers/index.js'

type Out = string | Out[]
const output = (dir = '.tshy-build/commonjs'): Out[] => {
  return readdirSync(dir, { withFileTypes: true })
    .sort(({ name: a }, { name: b }) => a.localeCompare(b, 'en'))
    .map((f): Out =>
      f.isDirectory() ? [f.name, output(`${dir}/${f.name}`)] : f.name,
    )
}

test('commonjs live dev build', async () => {
  chdir(
    testdir({
      'package.json': JSON.stringify({
        tshy: {
          commonjsDialects: ['blah', 'no-overrides'],
          exports: {
            '.': './src/index.ts',
            './blah': './src/blah.ts',
          },
        },
      }),
      src: {
        'index.ts': 'console.log("hello")',
        'blah.ts': 'base',
        'blah-blah.cts': 'blah override',
        'blah-cjs.cts': 'cjs override',
      },
    }),
  )
  const { buildLiveCommonJS } = await mockImport(
    () => import('../src/build-live-commonjs.js'),
    [
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
    ],
  )
  buildLiveCommonJS()
  assert.snapshot(output())
  // the override is in the place of the original
  const read = (f: string) => readFileSync(f, 'utf8')
  const dir = '.tshy-build/commonjs'
  assert.equal(read(`${dir}/blah.ts`), 'cjs override')
  assert.equal(read(`${dir}/blah/blah.ts`), 'blah override')
  assert.equal(read(`${dir}/no-overrides/blah.ts`), 'base')
  assert.equal(read('src/blah.ts'), 'base')
})

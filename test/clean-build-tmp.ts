import { statSync } from 'fs'
import { assert, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'
import cleanBuildTmp from '../src/clean-build-tmp.js'
import readTypescriptConfig from '../src/read-typescript-config.js'

test('no incremental build, just delete it', async () => {
  readTypescriptConfig().compilerOptions.incremental = false
  readTypescriptConfig().compilerOptions.composite = false
  chdir(
    testdir({
      '.tshy-build': {},
    }),
  )
  await cleanBuildTmp()
  assert.throws(() => statSync('.tshy-build'), Error)
})

test('no tsbuildinfo, just delete it', async () => {
  readTypescriptConfig().compilerOptions.incremental = true
  readTypescriptConfig().compilerOptions.composite = true
  chdir(
    testdir({
      '.tshy-build': {},
    }),
  )
  await cleanBuildTmp()
  assert.throws(() => statSync('.tshy-build'), Error)
})

test('remove files not found in src', async () => {
  readTypescriptConfig().compilerOptions.composite = true
  chdir(
    testdir({
      '.tshy-build': {
        '.tshy': { 'esm.tsbuildinfo': '{}' },
        esm: {
          'a.d.ts': '',
          'a.js': '',
          'a.js.map': '',
          'a.d.ts.map': '',
          'a.jsx': '',
          'a.jsx.map': '',
          dir: {
            'b.d.ts': '',
            'b.js': '',
            'b.js.map': '',
            'b.d.ts.map': '',
          },
          'x.d.ts': '',
          'x.js': '',
          'x.js.map': '',
          'x.d.ts.map': '',
          'm.mjs': '',
          'm.d.mts': '',
          'c.cjs': '',
          'c.d.cts': '',
          xdir: {
            'x.d.ts': '',
            'x.js': '',
            'x.js.map': '',
            'x.d.ts.map': '',
          },
        },
      },
      src: {
        'a.tsx': '',
        dir: {
          'b.ts': '',
        },
      },
    }),
  )
  await cleanBuildTmp()
  assert.throws(() => statSync('.tshy-build/dist/esm/x.js.map'), Error)
  assert.throws(() => statSync('.tshy-build/dist/esm/x.d.ts'), Error)
})

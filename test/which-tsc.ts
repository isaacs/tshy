import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

test('resolve from current project if present', async () => {
  const dir = testdir({
    node_modules: {
      typescript: {
        'package.json': JSON.stringify({
          bin: './bin/tsc',
          exports: {
            './package.json': './package.json',
          },
        }),
        bin: {
          tsc: 'imma typa script complier',
        },
      },
    },
  })
  chdir(dir)
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [[() => import('../src/which-tsc.js'), {}]],
  )
  assert.equal(tsc, resolve(dir, 'node_modules/typescript/bin/tsc'))
})

test('resolve from here', async () => {
  // not in this project, so that it does not find node_modules
  chdir(tmpdir())
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [[() => import('../src/which-tsc.js'), {}]],
  )
  assert.equal(
    tsc,
    resolve(
      fileURLToPath(import.meta.url),
      '../../node_modules/typescript/bin/tsc',
    ),
  )
})

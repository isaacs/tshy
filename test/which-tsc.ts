import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

test('resolve from current project if present, default', async () => {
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
    [[() => import('../src/config.js'), { default: {} }]],
  )
  assert.equal(tsc, resolve(dir, 'node_modules/typescript/bin/tsc'))
})

test('resolve from current project if present, tsgo', async () => {
  const dir = testdir({
    'package.json': JSON.stringify({}),
    src: {},
    node_modules: {
      '@typescript': {
        'native-preview': {
          bin: {
            'tsgo.js': 'imma typa go script compiler',
          },
          'package.json': JSON.stringify({
            bin: './bin/tsgo.js',
            exports: {
              './package.json': './package.json',
            },
          }),
        },
      },
    },
  })
  chdir(dir)
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [
      [
        () => import('../src/config.js'),
        { default: { compiler: 'tsgo' } },
      ],
    ],
  )
  assert.equal(
    tsc,
    resolve(dir, 'node_modules/@typescript/native-preview/bin/tsgo.js'),
  )
})

test('resolve from here', async () => {
  // not in this project, so that it does not find node_modules
  chdir(tmpdir())
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [
      [
        () => import('../src/config.js'),
        { default: { compiler: 'tsgo' } },
      ],
    ],
  )
  assert.equal(
    tsc,
    resolve(
      fileURLToPath(import.meta.url),
      '../../node_modules/@typescript/native-preview/bin/tsgo.js',
    ),
  )
})

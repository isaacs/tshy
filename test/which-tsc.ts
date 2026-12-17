import { assert, mockImport, test, testdir } from 'ubqtest'
import { capture, chdir } from './helpers/index.js'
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
    [[() => import('../src/config.js'), { default: {} }]],
  )
  assert.equal(tsc, resolve(dir, 'node_modules/typescript/bin/tsc'))
})

test('resolve from here', async () => {
  // not in this project, so that it does not find node_modules
  chdir(tmpdir())
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [[() => import('../src/config.js'), { default: {} }]],
  )
  assert.equal(
    tsc,
    resolve(
      fileURLToPath(import.meta.url),
      '../../node_modules/typescript/bin/tsc',
    ),
  )
})

test('resolve the package named in the config', async () => {
  const pkg = { 'package.json': '{}', bin: { tsc: '' } }
  const dir = testdir({
    node_modules: { typescript: pkg, 'typescript-7': pkg },
  })
  chdir(dir)
  const { default: tsc } = await mockImport(
    () => import('../src/which-tsc.js'),
    [
      [
        () => import('../src/config.js'),
        { default: { typescript: 'typescript-7' } },
      ],
    ],
  )
  assert.equal(tsc, resolve(dir, 'node_modules/typescript-7/bin/tsc'))
})

test('fail if the package named in the config is missing', async () => {
  chdir(testdir({ node_modules: {} }))
  const failures: string[] = []
  const exits = capture(process, 'exit', () => {
    throw new Error('exit')
  })
  await assert.rejects(
    mockImport(
      () => import('../src/which-tsc.js'),
      [
        [
          () => import('../src/config.js'),
          { default: { typescript: 'typescript-7' } },
        ],
        [
          () => import('../src/fail.js'),
          { default: (msg: string) => failures.push(msg) },
        ],
      ],
    ),
    /exit/,
  )
  assert.deepEqual(exits(), [[1]])
  assert.deepEqual(failures, [
    'could not find the tshy.typescript package: typescript-7',
  ])
})

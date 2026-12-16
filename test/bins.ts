import type { Mode, PathLike } from 'fs'
import { resolve } from 'path'
import { assert, mockImport, spy, test } from 'ubqtest'
import { takeArgs } from './helpers/index.js'

test('no bin, no chmod', async () => {
  const chmodSync = spy((_: PathLike, __: Mode) => {})
  const { default: bins } = (await mockImport(
    () => import('../src/bins.js'),
    [
      [() => import('../src/package.js'), { default: {} }],
      [() => import('node:fs'), { chmodSync }],
    ],
  )) as typeof import('../src/bins.js')
  bins()
  assert.deepEqual(takeArgs(chmodSync), [])
})

test('chmod bin string', async () => {
  const chmodSync = spy((_: PathLike, __: Mode) => {})
  const { default: bins } = (await mockImport(
    () => import('../src/bins.js'),
    [
      [
        () => import('../src/package.js'),
        { default: { bin: './bin.js' } },
      ],
      [() => import('node:fs'), { chmodSync }],
    ],
  )) as typeof import('../src/bins.js')
  bins()
  assert.deepEqual(takeArgs(chmodSync), [[resolve('./bin.js'), 0o755]])
})

test('chmod bin object', async () => {
  const chmodSync = spy((_: PathLike, __: Mode) => {})
  const { default: bins } = await mockImport(
    () => import('../src/bins.js'),
    [
      [
        () => import('../src/package.js'),
        {
          default: { bin: { a: './a.js', b: './b.js' } },
        },
      ],
      [() => import('node:fs'), { chmodSync }],
    ],
  )
  bins()
  assert.deepEqual(takeArgs(chmodSync), [
    [resolve('./a.js'), 0o755],
    [resolve('./b.js'), 0o755],
  ])
})

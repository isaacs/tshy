import type { SpawnSyncReturns } from 'child_process'
import { readdirSync } from 'fs'
import { assert, mockImport, spy, test, testdir } from 'ubqtest'
import {
  chdir,
  cleanPaths,
  freshSources,
  takeArgs,
} from './helpers/index.js'

const spawnSuccess: SpawnSyncReturns<Buffer> = {
  status: 0,
  signal: null,
  pid: 123,
  output: [],
  stdout: Buffer.alloc(0),
  stderr: Buffer.alloc(0),
}

const spawnFail: SpawnSyncReturns<Buffer> = {
  status: 1,
  signal: null,
  pid: 123,
  output: [],
  stdout: Buffer.alloc(0),
  stderr: Buffer.alloc(0),
}

import { spawnSync as ogSpawnSync } from 'node:child_process'
let spawnResult = spawnSuccess
const spawnSync = spy((...a: any[]) => {
  //@ts-ignore
  ogSpawnSync(...a)
  return spawnResult
})

type Out = string | Out[]
const output = (dir = '.tshy-build/commonjs'): Out[] => {
  return readdirSync(dir, { withFileTypes: true })
    .sort(({ name: a }, { name: b }) => a.localeCompare(b, 'en'))
    .map((f): Out =>
      f.isDirectory() ? [f.name, output(`${dir}/${f.name}`)] : f.name,
    )
}

test('basic commonjs build', async () => {
  spawnResult = spawnSuccess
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
        'blah.ts': `
          //@ts-ignore
          export const u = import.meta.url
        `,
        'blah-blah.cts': `
          //@ts-ignore
          export const u = 'file:///blah/blah.blah'
        `,
        'blah-cjs.cts': `
          import { pathToFileURL } from 'node:url'
          export const u = String(pathToFileURL(__filename))
        `,
      },
    }),
  )
  let buildFailed = false
  const { buildCommonJS } = await mockImport(
    () => import('../src/build-commonjs.js'),
    [
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
      [
        () => import('node:child_process'),
        { spawnSync: spawnSync as any },
      ],
      [
        () => import('../src/build-fail.js'),
        {
          default: (() => {
            buildFailed = true
          }) as any,
        },
      ],
    ],
  )
  buildCommonJS()
  assert.equal(buildFailed, false)
  assert.snapshot(output(), 'output')
  assert.snapshot(cleanPaths(takeArgs(spawnSync)), 'spawnSync args')
})

test('build failure', async () => {
  spawnResult = spawnFail
  chdir(
    testdir({
      'package.json': JSON.stringify({
        tshy: {
          exports: {
            '.': './src/index.ts',
            './blah': './src/blah.ts',
          },
        },
      }),
      src: {
        'index.ts': 'console.log("hello")',
        'blah.ts': `
          //@ts-ignore
          export const u = import.meta.url
        `,
        'blah-cjs.cts': `
          import { pathToFileURL } from 'url'
          export const u = pathToFileURL(__filename)
        `,
      },
    }),
  )
  let buildFailed = false
  const { buildCommonJS } = await mockImport(
    () => import('../src/build-commonjs.js'),
    [
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
      [
        () => import('node:child_process'),
        { spawnSync: spawnSync as any },
      ],
      [
        () => import('../src/build-fail.js'),
        {
          default: (() => {
            buildFailed = true
          }) as any,
        },
      ],
    ],
  )
  buildCommonJS()
  assert.equal(buildFailed, true)
  assert.snapshot(output(), 'output')
  assert.snapshot(cleanPaths(takeArgs(spawnSync)), 'spawnSync args')
})

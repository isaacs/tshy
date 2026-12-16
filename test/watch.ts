import chalk from 'chalk'
import type { SpawnOptions } from 'child_process'
import type { ChokidarOptions } from 'chokidar'
import EventEmitter from 'events'
import {
  any,
  assert,
  beforeEach,
  test,
  testdir,
  mockImport,
} from 'ubqtest'
import type { MockList } from './helpers/index.js'
import { chdir, capture, cleanPaths } from './helpers/index.js'
import {
  bin,
  options,
  rootPJ,
  src,
  srcNM,
  srcPJ,
  targets,
} from '../src/watch.js'
import { writeFileSync } from 'fs'
import { basename, resolve } from 'path'

chalk.level = 3

test('watch options and targets', () => {
  assert.snapshot(
    cleanPaths({ options, srcPJ, srcNM, src, rootPJ, targets, bin }),
  )

  if (typeof options.ignored !== 'function') {
    throw new Error('expect options.ignored to be a function')
  }
  assert.equal(options.ignored('./src/package.json'), true)
  assert.equal(options.ignored('./src/package.json'), true)
  assert.equal(options.ignored('./src/node_modules/xyz'), true)
  assert.equal(options.ignored('./src/node_modules'), true)
  assert.equal(options.ignored('./package.json'), false)
  assert.equal(options.ignored('./src/x.ts'), false)
})

const logs = capture(console, 'log')
const errs = capture(console, 'error')

const mockChalk = {
  green: chalk.green,
  cyan: { dim: chalk.cyan.dim },
  red: chalk.red,
}

type SpawnResult = {
  code: number | null
  signal: NodeJS.Signals | null
}
const spawnOK: SpawnResult = { code: 0, signal: null }
const spawnExitCode: SpawnResult = { code: 1, signal: null }
let spawnResult: SpawnResult = spawnOK

const mockSpawn = (cmd: string, args: string[], options: SpawnOptions) => {
  assert.equal(cmd, process.execPath)
  assert.deepEqual(args, [bin])
  assert.deepEqual(options, { stdio: 'inherit' })
  const child = new EventEmitter()
  setTimeout(() =>
    child.emit('close', spawnResult.code, spawnResult.signal),
  )
  return child
}

let mockWatcher: EventEmitter
beforeEach(() => {
  mockWatcher = new EventEmitter()
})
const mockChokidar = {
  watch: (watchTargets: string[], watchOptions: ChokidarOptions) => {
    assert.deepEqual(
      new Set(watchTargets.map(w => basename(w))),
      new Set(['src', 'package.json']),
    )
    assert.match(watchOptions, { ...options, ignored: any.function })
    return mockWatcher
  },
}

const watchMocks: MockList = [
  [() => import('chalk'), { default: mockChalk as any }],
  [() => import('node:child_process'), { spawn: mockSpawn as any }],
  [() => import('chokidar'), mockChokidar as any],
  // a new instance, so that each test has its own buffer of messages
  [() => import('../src/console.js'), {}],
]

test('build whenever changes happen', async () => {
  const dir = testdir({
    'package.json': JSON.stringify({}),
    src: { 'index.ts': 'export {}' },
  })
  chdir(dir)
  const {
    default: watch,
    rootPJ,
    src,
    srcPJ,
  } = await mockImport(() => import('../src/watch.js'), watchMocks)
  watch()
  // if this fails, do not proceed, will break actual package.json file
  assert.equal(rootPJ, resolve(dir, 'package.json'))
  // immediately trigger changes to the pj and other stuff
  // this does not trigger a change, because it hasn't changed
  mockWatcher.emit('all', 'change', rootPJ)
  // this is ignored
  mockWatcher.emit('all', 'addDir', src)
  // this is ignored
  mockWatcher.emit('all', 'change', srcPJ)
  // this one should trigger a rebuild
  mockWatcher.emit('all', 'change', 'src/index.ts')
  await new Promise<void>(r => setTimeout(r, 100))
  assert.snapshot(logs())
  assert.snapshot(errs())
  // now edit the rootPJ and trigger again
  writeFileSync(
    rootPJ,
    JSON.stringify({
      name: 'this is new',
      tshy: {},
    }),
  )
  mockWatcher.emit('all', 'change', rootPJ)
  await new Promise<void>(r => setTimeout(r, 100))
  assert.snapshot(logs(), 'logs after package.json change')
  assert.snapshot(errs(), 'errs after package.json change')
})

test('build failure', async () => {
  spawnResult = spawnExitCode
  const { default: watch } = await mockImport(
    () => import('../src/watch.js'),
    watchMocks,
  )
  watch()
  await new Promise<void>(r => setTimeout(r, 100))
  assert.snapshot(logs(), 'logs before change')
  assert.snapshot(errs(), 'errs before change')
  mockWatcher.emit('all', 'change', 'src/x.ts')
  await new Promise<void>(r => setTimeout(r, 100))
  assert.snapshot(logs(), 'logs after change')
  assert.snapshot(errs(), 'errs after change')
  spawnResult = spawnOK
})

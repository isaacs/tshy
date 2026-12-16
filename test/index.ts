import { any, assert, env, mockImport, stub, test } from 'ubqtest'
import { capture } from './helpers/index.js'
env({ FORCE_COLOR: '0' })
const mockConsole = {
  log: () => {},
  debug: () => {},
}

test('build if there are no arguments', async () => {
  stub(process, 'argv', [process.execPath, 'index.js'])
  const logs = capture(mockConsole, 'log')
  const debug = capture(mockConsole, 'debug')
  let buildCalled = false
  await mockImport(
    () => import('../src/index.js'),
    [
      [() => import('../src/console.js'), mockConsole],
      [
        () => import('../src/build.js'),
        {
          default: async () => {
            buildCalled = true
          },
        },
      ],
    ],
  )
  assert.equal(buildCalled, true)
  assert.match(debug(), [
    ['building', process.cwd()],
    ['tshy config', any.object],
    ['exports', any.object],
  ])
  assert.deepEqual(logs(), [['success!']])
})

test('print help message', async () => {
  stub(process, 'argv', [process.execPath, 'index.js', '--help'])
  let usageCalled: string | undefined = undefined
  await mockImport(
    () => import('../src/index.js'),
    [
      [
        () => import('../src/usage.js'),
        {
          default: ((n?: string) => (usageCalled = n)) as any,
        },
      ],
    ],
  )
  assert.equal(usageCalled, undefined)
})

test('print usage and error for unknown arg', async () => {
  stub(process, 'argv', [process.execPath, 'index.js', 'xyz'])
  let usageCalled: string | undefined = undefined
  await mockImport(
    () => import('../src/index.js'),
    [
      [
        () => import('../src/usage.js'),
        {
          default: ((n?: string) => (usageCalled = n)) as any,
        },
      ],
    ],
  )
  assert.equal<unknown>(usageCalled, `Unknown argument: xyz`)
})

test('watch if --watch specified', async () => {
  stub(process, 'argv', [process.execPath, 'index.js', '--watch'])
  let watchCalled = false
  await mockImport(
    () => import('../src/index.js'),
    [
      [
        () => import('../src/watch.js'),
        {
          default: () => (watchCalled = true),
        },
      ],
    ],
  )
  assert.equal(watchCalled, true)
})

import { assert, env, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'
const logs = capture(console, 'log')
const errors = capture(console, 'error')

test('no verbosity setting', async () => {
  env({ TSHY_VERBOSE: undefined })
  const console = (await mockImport(
    () => import('../src/console.js'),
    [[() => import('../src/console.js'), {}]],
  )) as typeof import('../src/console.js')
  console.log('hello')
  console.debug('debug')
  console.error('error')
  assert.deepEqual(logs(), [])
  assert.deepEqual(errors(), [])
  console.print()
  assert.deepEqual(logs(), [])
  assert.deepEqual(errors(), [['debug'], ['error']])
})

test('verbose=1', async () => {
  env({ TSHY_VERBOSE: '1' })
  const console = (await mockImport(
    () => import('../src/console.js'),
    [[() => import('../src/console.js'), {}]],
  )) as typeof import('../src/console.js')
  console.log('hello')
  console.debug('debug')
  console.error('error')
  assert.deepEqual(logs(), [['hello']])
  assert.deepEqual(errors(), [['error']])
  console.print()
  assert.deepEqual(logs(), [])
  assert.deepEqual(errors(), [['debug']])
})

test('verbose=2', async () => {
  env({ TSHY_VERBOSE: '2' })
  const console = (await mockImport(
    () => import('../src/console.js'),
    [[() => import('../src/console.js'), {}]],
  )) as typeof import('../src/console.js')
  console.log('hello')
  console.debug('debug')
  console.error('error')
  assert.deepEqual(logs(), [['hello']])
  assert.deepEqual(errors(), [['debug'], ['error']])
  console.print()
  assert.deepEqual(logs(), [])
  assert.deepEqual(errors(), [])
})

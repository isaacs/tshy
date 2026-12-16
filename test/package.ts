import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir, capture } from './helpers/index.js'

test('load package successfully', async () => {
  const { default: pkg } = await mockImport(
    () => import('../src/package.js'),
    [[() => import('../src/package.js'), {}]],
  )
  assert.equal(pkg.name, 'tshy')
  assert.equal(pkg.type, 'module')
})

test('respect package.type', async () => {
  chdir(
    testdir({
      'package.json': JSON.stringify({ type: 'commonjs' }),
    }),
  )
  const { default: pkg } = await mockImport(
    () => import('../src/package.js'),
    [[() => import('../src/package.js'), {}]],
  )
  assert.equal(pkg.type, 'commonjs')
})

test('unsuccessfully fails build', async () => {
  const exits = capture(process, 'exit')
  chdir(testdir())
  let failed = false
  await mockImport(
    () => import('../src/package.js'),
    [[() => import('../src/fail.js'), { default: () => (failed = true) }]],
  )
  assert.deepEqual(exits(), [[1]])
  assert.equal(failed, true)
})

test('fail if the package.json is not an object', async () => {
  const exits = capture(process, 'exit')
  chdir(
    testdir({
      'package.json': '[null, 1, "asdf"]',
    }),
  )
  let failed = false
  await mockImport(
    () => import('../src/package.js'),
    [[() => import('../src/fail.js'), { default: () => (failed = true) }]],
  )
  assert.deepEqual(exits(), [[1]])
  assert.equal(failed, true)
})

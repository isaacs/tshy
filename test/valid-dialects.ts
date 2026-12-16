import { assert, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'

test('only esm and commonjs are valid', async () => {
  const exits = capture(process, 'exit', () => false)
  let failed = false
  const { default: validDialects } = (await mockImport(
    () => import('../src/valid-dialects.js'),
    [[() => import('../src/fail.js'), { default: () => (failed = true) }]],
  )) as typeof import('../src/valid-dialects.js')

  assert.equal(validDialects(['esm', 'commonjs']), true)
  assert.equal(validDialects(['commonjs']), true)
  assert.equal(validDialects(['esm']), true)

  assert.equal(validDialects(false), false)
  assert.deepEqual(exits(), [[1]])
  assert.equal(failed, true)
  failed = false

  assert.equal(validDialects(['esm', 'blah']), false)
  assert.deepEqual(exits(), [[1]])
  assert.equal(failed, true)
  failed = false
})

import { any, assert, mockImport, spy, test } from 'ubqtest'
import { capture, takeArgs } from './helpers/index.js'
test('exclude must be an array with items', async () => {
  const exits = capture(process, 'exit', () => false)
  const mf = spy(() => {})
  const fails = () => takeArgs(mf)
  const { default: validExclude } = (await mockImport(
    () => import('../src/valid-exclude.js'),
    [[() => import('../src/fail.js'), { default: mf }]],
  )) as typeof import('../src/valid-exclude.js')

  assert.equal(validExclude(['a', 'b']), true)
  assert.equal(validExclude(['']), true)

  assert.equal(validExclude([]), false)
  const f = fails()
  assert.match(f, [[any.string]])
  assert.match(exits(), [[1]])

  assert.equal(validExclude(false), false)
  assert.equal(validExclude(true), false)
  assert.equal(validExclude(123), false)
})

import { assert, test } from 'ubqtest'

import validCompiler from '../src/valid-compiler.js'

test('only tsc and tsgo are valid', () => {
  assert.equal(validCompiler('hello'), false)
  assert.equal(validCompiler({ hello: 'world' }), false)
  assert.equal(validCompiler('tsgo'), true)
  assert.equal(validCompiler('tsc'), true)
  assert.equal(validCompiler(), true)
})

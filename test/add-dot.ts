import { assert, test } from 'ubqtest'
import addDot from '../src/add-dot.js'

test('add ./ only if it is not there', () => {
  assert.equal(addDot('./foo'), './foo')
  assert.equal(addDot('foo'), './foo')
})

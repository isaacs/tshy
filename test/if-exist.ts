import { readdirSync } from 'fs'
import { assert, test, testdir } from 'ubqtest'
import ifExist from '../src/if-exist.js'

test('unlink and rename ignore files that do not exist', () => {
  const dir = testdir({
    a: 'a',
    b: 'b',
  })

  ifExist.unlink(dir + '/x')
  ifExist.rename(dir + '/x', dir + '/z')

  assert.deepEqual(new Set(readdirSync(dir)), new Set(['a', 'b']))

  ifExist.unlink(dir + '/a')
  ifExist.rename(dir + '/b', dir + '/c')

  assert.deepEqual(readdirSync(dir), ['c'])
})

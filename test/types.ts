import { assert, test } from 'ubqtest'
test('types has no runtime exports', async () => {
  // just here for the coverage, to verify that nothing is there
  assert.deepEqual(Object.keys(await import('../src/types.js')), [])
})

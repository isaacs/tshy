import { assert, mockImport, test } from 'ubqtest'
test('bin-min loads index and exports nothing', async () => {
  const binMin = await mockImport(
    () => import('../src/bin-min.mjs'),
    [[() => import('../src/index.js'), {}]],
  )
  assert.deepEqual(Object.keys(binMin), [])
})

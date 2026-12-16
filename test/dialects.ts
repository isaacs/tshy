import { assert, mockImport, test } from 'ubqtest'

test('dialects from config, or both by default', async () => {
  const { default: dialects } = (await mockImport(
    () => import('../src/dialects.js'),
    [
      [
        () => import('../src/config.js'),
        { default: { dialects: ['esm'] } },
      ],
    ],
  )) as typeof import('../src/dialects.js')
  const { default: dialectsEmpty } = (await mockImport(
    () => import('../src/dialects.js'),
    [[() => import('../src/config.js'), { default: {} }]],
  )) as typeof import('../src/dialects.js')

  assert.deepEqual(dialects, ['esm'])
  assert.deepEqual(dialectsEmpty, ['esm', 'commonjs'])
})

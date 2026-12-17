import { assert, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'

test('typescript must be a package name', async () => {
  const failures: string[] = []
  const exits = capture(process, 'exit', () => false)
  const { default: validTypescript } = await mockImport(
    () => import('../src/valid-typescript.js'),
    [
      [
        () => import('../src/fail.js'),
        { default: (msg: string) => failures.push(msg) },
      ],
    ],
  )
  assert.equal(validTypescript(undefined), true)
  assert.equal(validTypescript('typescript-7'), true)
  assert.deepEqual(exits(), [])
  for (const bad of ['', true, { name: 'typescript' }]) {
    assert.equal(validTypescript(bad), false)
    assert.deepEqual(exits(), [[1]])
  }
  assert.deepEqual(failures, [
    'tshy.typescript must be a package name if defined, got: ""',
    'tshy.typescript must be a package name if defined, got: true',
    'tshy.typescript must be a package name if defined, got: {"name":"typescript"}',
  ])
})

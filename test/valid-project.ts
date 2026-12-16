import { assert, mockImport, test, testdir } from 'ubqtest'
import { capture } from './helpers/index.js'
test('project must be a tsconfig file on disk', async () => {
  const failures: string[] = []
  const exits = capture(process, 'exit', () => false)
  const { default: validProject } = await mockImport(
    () => import('../src/valid-project.js'),
    [
      [
        () => import('../src/fail.js'),
        { default: (msg: string) => failures.push(msg) },
      ],
    ],
  )
  assert.equal(validProject('asdf'), false)
  assert.deepEqual(exits(), [[1]])
  assert.deepEqual(failures, [
    'tshy.project must point to a tsconfig file on disk, got: "asdf"',
  ])
  const dir = testdir({ 'tsconfig.json': JSON.stringify({}) })
  assert.equal(validProject(dir + '/tsconfig.json'), true)
})

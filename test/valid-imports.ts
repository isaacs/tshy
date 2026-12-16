import { assert, beforeEach, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'
import type { Package } from '../src/types.js'

let failed: undefined | string = undefined

const { default: validImports } = (await mockImport(
  () => import('../src/valid-imports.js'),
  [
    [
      () => import('../src/fail.js'),
      {
        default: (m: string) => (failed = m),
      },
    ],
  ],
)) as typeof import('../src/valid-imports.js')

let exits: () => unknown[][]
beforeEach(() => {
  exits = capture(process, 'exit')
})

const cases: [pkg: Omit<Package, 'name' | 'version'>, ok: boolean][] = [
  [{}, true],
  [{ imports: 'asdf' }, false],
  [{ imports: [] }, false],
  [{ imports: { '#x': {} } }, true],
  [{ imports: { '#x': 'y' } }, true],
  [{ imports: { x: 'y' } }, false],
  [{ imports: { '#': 'y' } }, false],
  [{ imports: { '#x': './src/x' } }, true],
  [{ imports: { '#x': ['./src/x'] } }, false],
]

for (const [pkg, ok] of cases) {
  test(JSON.stringify({ pkg }), () => {
    const actual = validImports(pkg as Package)
    if (!ok) {
      assert(!actual, 'should not be ok')
      assert.snapshot(failed, 'failure message')
      assert.equal(typeof failed, 'string')
      assert.deepEqual(exits(), [[1]], 'exited in error')
    } else {
      assert.equal(actual, true, 'should be ok')
      assert.equal(failed, undefined, 'no failure message')
      assert.deepEqual(exits(), [], 'no error exit')
    }
    failed = undefined
  })
}

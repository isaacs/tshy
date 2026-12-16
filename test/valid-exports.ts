import { assert, beforeEach, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'

let exits: () => unknown[][]
beforeEach(() => {
  exits = capture(process, 'exit', () => false)
})
let failed: string | undefined = undefined
const { default: validExports } = (await mockImport(
  () => import('../src/valid-exports.js'),
  [
    [
      () => import('../src/fail.js'),
      { default: (m: string) => (failed = m) },
    ],
  ],
)) as typeof import('../src/valid-exports.js')

beforeEach(() => (failed = undefined))

const cases: [any, boolean][] = [
  [false, false],
  [null, false],
  [[], false],
  [{ x: './src/x.ts' }, false],
  [{ './b': { require: './src/blah.ts' } }, false],
  [{ './b': './src/blah.ts' }, true],
  [{ './b': 'src/b.ts' }, true],
  [{ './B': 8 }, false],
  [{ './b': { require: './blah.js' } }, true],
]

for (const [exp, ok] of cases) {
  test(JSON.stringify(exp) + ' ' + ok, async () => {
    const v = validExports(exp)
    if (!ok) {
      assert.equal(v, false)
      assert.snapshot(failed, 'message')
      assert.snapshot(JSON.stringify(exits()), 'exits')
    } else {
      assert.equal(v, true, failed || 'should be valid')
      assert.equal(failed, undefined)
      assert.deepEqual(exits(), [])
      assert.snapshot(exp, 'export result')
    }
  })
}

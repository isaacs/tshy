import { assert, beforeEach, mockImport, test, testdir } from 'ubqtest'
import { chdir, capture } from './helpers/index.js'
import type { TshyConfig } from '../src/types.js'
const mockFail = {
  default: (..._: any[]) => {},
}
const fails = capture(mockFail, 'default')
let exits: () => unknown[][]
beforeEach(() => {
  exits = capture(process, 'exit')
})

chdir(
  testdir({
    src: {
      folderinsrc: {},
      'fileinsrc.ts': '',
    },
  }),
)

const { default: validExtraDialects } = (await mockImport(
  () => import('../src/valid-extra-dialects.js'),
  [[() => import('../src/fail.js'), mockFail]],
)) as typeof import('../src/valid-extra-dialects.js')

const cases: [config: TshyConfig, ok: boolean][] = [
  [{}, true],
  [{ commonjsDialects: ['blah'] }, true],
  [{ esmDialects: ['blah'] }, true],
  [
    { esmDialects: ['src/fileinsrc.ts'], commonjsDialects: ['blah'] },
    false,
  ],
  [{ esmDialects: ['folderinsrc'], commonjsDialects: ['blah'] }, false],
  [{ esmDialects: ['blah'], commonjsDialects: ['bloo'] }, true],
  [{ sourceDialects: ['blah'], commonjsDialects: ['blah'] }, false],
  [{ sourceDialects: ['@blah/source'], commonjsDialects: ['blah'] }, true],
  [{ sourceDialects: ['blah'], esmDialects: ['blah'] }, false],
  [{ sourceDialects: ['blah'], commonjsDialects: ['bloo'] }, true],
  [{ esmDialects: ['blah'], sourceDialects: ['blah'] }, false],
  [{ esmDialects: ['blah'], sourceDialects: ['bloo'] }, true],
  [{ esmDialects: ['default'] }, false],
  [{ esmDialects: ['import'] }, false],
  [{ esmDialects: ['require'] }, false],
  [{ esmDialects: ['commonjs'] }, false],
  [{ esmDialects: ['cjs'] }, false],
  [{ esmDialects: ['source'] }, false],
  [{ sourceDialects: ['source'] }, false],
  //@ts-expect-error
  [{ esmDialects: [123] }, false],
  //@ts-expect-error
  [{ commonjsDialects: [123] }, false],
]

for (const [config, ok] of cases) {
  test(JSON.stringify(config), () => {
    const valid = validExtraDialects(config)
    if (ok) {
      assert.equal(valid, true, 'is valid')
      assert.deepEqual(fails(), [], 'no fails')
      assert.deepEqual(exits(), [], 'no exits')
    } else {
      assert.notEqual(valid, true, 'not valid')
      assert.snapshot(fails(), 'failure message')
      assert.deepEqual(exits(), [[1]], 'exit in error')
    }
  })
}

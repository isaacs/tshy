import { assert, test } from 'ubqtest'
import validExternalExport from '../src/valid-external-export.js'

test('an external export must not be in ./src', () => {
  const cases: [any, boolean][] = [
    [{}, true],
    [[], true],
    [null, true],
    [undefined, true],
    [{ require: './src/x.js', import: null }, false],
    [{ import: './src/x.js', require: null }, false],
    [{ import: './blah/x.js', require: null }, true],
  ]

  for (const [exp, ok] of cases) {
    assert.equal(
      validExternalExport(exp),
      ok,
      JSON.stringify(exp) + ' ' + ok,
    )
  }
})

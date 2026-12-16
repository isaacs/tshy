import { readFileSync } from 'fs'
import { resolve } from 'path'
import { assert, test, testdir } from 'ubqtest'
import setFolderDialect from '../src/set-folder-dialect.js'

test('write and remove the package.json of a dialect', () => {
  const dir = testdir()

  const expect = (n?: string) => {
    if (!n) {
      assert.throws(
        () => readFileSync(resolve(dir, 'package.json'), 'utf8'),
        Error,
      )
    } else {
      const expect = JSON.stringify({ type: n }, null, 2) + '\n'
      const actual = readFileSync(resolve(dir, 'package.json'), 'utf8')
      assert.equal(actual, expect)
    }
  }

  setFolderDialect(dir, 'esm')
  expect('module')
  setFolderDialect(dir)
  expect()
  setFolderDialect(dir, 'commonjs')
  expect('commonjs')
})

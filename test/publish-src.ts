import { assert, describe, test } from 'ubqtest'
import publishSrc, { optedOut } from '../src/publish-src.js'
import type { Package } from '../src/types.js'

const run = (files: unknown, exclude?: string[]) => {
  const pkg = { name: 'x', version: '1.2.3', files } as Package
  publishSrc(pkg, exclude)
  return pkg.files
}

describe('leave files alone', () => {
  const cases: unknown[] = [
    undefined,
    'not an array',
    ['dist', 'src'],
    ['src/'],
    ['./src'],
    ['/src'],
    ['src/**/*.ts', '!src/**/*.test.ts'],
    ['**'],
    ['*'],
    ['.'],
    ['dist', '!src'],
    ['dist', '!./src/'],
    ['dist', '!src/**'],
  ]
  for (const files of cases) {
    test(JSON.stringify(files) ?? 'undefined', () => {
      assert.deepEqual(run(files, ['src/**/*.test.ts']), files)
    })
  }
})

test('add src', () => {
  assert.deepEqual(run(['dist']), ['dist', 'src'])
  assert.deepEqual(run([]), ['src'])
  assert.deepEqual(run(['dist/src']), ['dist/src', 'src'])
  assert.deepEqual(run(['src2']), ['src2', 'src'])
  assert.deepEqual(run(['dist', '!test']), ['dist', '!test', 'src'])
})

test('do not publish what the build excludes', () => {
  const expect = ['dist', 'src', '!src/**/*.test.ts', '!src/fixtures']
  const exclude = ['./src/**/*.test.ts', 'src/fixtures/']
  const first = run(['dist'], exclude)
  assert.deepEqual(first, expect)
  assert.deepEqual(run(first, exclude), expect)
})

test('optedOut', () => {
  const pkg = { name: 'x', version: '1.2.3' }
  assert.equal(optedOut(pkg), false)
  assert.equal(optedOut({ ...pkg, files: ['dist'] }), false)
  assert.equal(optedOut({ ...pkg, files: ['!src/**/*.test.ts'] }), false)
  assert.equal(optedOut({ ...pkg, files: ['dist', '!src'] }), true)
})

import chalk from 'chalk'
import { assert, beforeEach, describe, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'

import fail from '../src/fail.js'

chalk.level = 3

const { default: link } = await mockImport(
  () => import('../src/usage.js'),
  [
    [
      () => import('chalk'),
      { default: { level: 3, red: { bold: (s: string) => s } } } as any,
    ],
    [() => import('../src/fail.js'), { default: fail }],
  ],
)
const { default: noLink } = await mockImport(
  () => import('../src/usage.js'),
  [
    [
      () => import('chalk'),
      { default: { level: 0, red: { bold: (s: string) => s } } } as any,
    ],
    [() => import('../src/fail.js'), { default: fail }],
  ],
)

let exits: () => unknown[][]
beforeEach(() => {
  exits = capture(process, 'exit')
})
const errs = capture(console, 'error')
const logs = capture(console, 'log')

describe('no error', () => {
  test('with link', async () => {
    link()
    assert.deepEqual(errs(), [])
    assert.deepEqual(exits(), [[0]])
    assert.snapshot(
      logs()
        .map(s => s.join(''))
        .join('\n'),
    )
  })
  test('no link', async () => {
    noLink()
    assert.deepEqual(errs(), [])
    assert.deepEqual(exits(), [[0]])
    assert.snapshot(
      logs()
        .map(s => s.join(''))
        .join('\n'),
    )
  })
})

describe('with error', () => {
  test('with link', async () => {
    link('error string')
    assert.deepEqual(logs(), [])
    assert.deepEqual(exits(), [[1]])
    assert.snapshot(
      errs()
        .map(s => s.join(''))
        .join('\n'),
    )
  })
  test('no link', async () => {
    noLink('error string')
    assert.deepEqual(logs(), [])
    assert.deepEqual(exits(), [[1]])
    assert.snapshot(
      errs()
        .map(s => s.join(''))
        .join('\n'),
    )
  })
})

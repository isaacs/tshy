import chalk from 'chalk'
import { assert, beforeEach, test } from 'ubqtest'
import { capture } from './helpers/index.js'
import readTypescriptConfig from '../src/read-typescript-config.js'
import preventVerbatimModuleSyntax from '../src/prevent-verbatim-module-syntax.js'

chalk.level = 3

let exits: () => unknown[][]
beforeEach(() => {
  exits = capture(process, 'exit')
})
const errs = capture(console, 'error')
const logs = capture(console, 'log')

test('not set, no worries', () => {
  preventVerbatimModuleSyntax()
  assert.deepEqual(exits(), [])
  assert.deepEqual(errs(), [])
  assert.deepEqual(logs(), [])
})

test('is set, many worries', () => {
  readTypescriptConfig().compilerOptions.verbatimModuleSyntax = true
  preventVerbatimModuleSyntax()
  assert.deepEqual(exits(), [[1]])
  assert.snapshot(
    errs()
      .map(s => s.join(''))
      .join('\n'),
  )
  assert.deepEqual(logs(), [])
})

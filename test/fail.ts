import chalk from 'chalk'
import { assert, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'

chalk.level = 3

test('print the message, and the error if there is one', async () => {
  capture(process, 'exit', (...a: any[]) =>
    calls.push(['process.exit', a]),
  )
  const calls: [string, any[]][] = []

  const { default: fail } = (await mockImport(
    () => import('../src/fail.js'),
    [
      [
        () => import('../src/console.js'),
        {
          error: (...a: any[]) => calls.push(['console.error', a]),
          print: (...a: any[]) => calls.push(['console.print', a]),
        },
      ],
    ],
  )) as typeof import('../src/fail.js')

  fail('no error')
  fail('with error', { message: 'error message' } as unknown as Error)
  assert.snapshot(calls)
})

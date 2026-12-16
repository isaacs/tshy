import type { SpawnSyncReturns } from 'node:child_process'
import { assert, mockImport, test } from 'ubqtest'
import { capture } from './helpers/index.js'
test('clean up and exit when the build fails', async () => {
  capture(process, 'exit', (...a: any[]) =>
    calls.push(['process.exit', a]),
  )
  const calls: [string, any[]][] = []
  const { default: buildFail } = (await mockImport(
    () => import('../src/build-fail.js'),
    [
      [() => import('../src/tsconfig.js'), {}],
      [
        () => import('../src/package.js'),
        { default: { name: 'package' } },
      ],
      [
        () => import('../src/unbuilt-imports.js'),
        {
          unlink: async (...a: any[]) => {
            calls.push(['unlinkImports', a])
          },
        },
      ],
      [
        () => import('../src/self-link.js'),
        {
          unlink: (...a: any[]) => calls.push(['unlinkSelfDep', a]),
        },
      ],
      [
        () => import('../src/set-folder-dialect.js'),
        {
          default: (...a: any[]) => calls.push(['setFolderDialect', a]),
        },
      ],
      [
        () => import('../src/fail.js'),
        {
          default: (...a: any[]) => calls.push(['fail', a]),
        },
      ],
      [
        () => import('../src/console.js'),
        {
          error: (...a: any[]) => calls.push(['console.error', a]),
        },
      ],
    ],
  )) as typeof import('../src/build-fail.js')

  buildFail({
    code: 0,
    signal: 'testing',
  } as unknown as SpawnSyncReturns<Buffer>)

  assert.snapshot(calls)
})

import { cpSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { assert, describe, mockImport, stub, test, testdir } from 'ubqtest'
import { capture, chdir, freshSources } from './helpers/index.js'

describe('imports linking', () => {
  const require = createRequire(import.meta.url)

  // make sure one of them doesn't already have a scripts block

  for (const i of [
    'imports',
    'imports-with-star',
    'basic',
    'basic-imports-only-deps',
    'basic-custom-project',
  ]) {
    test(i, async () => {
      // build in a copy, because test/build.ts reads the same fixtures
      const dir = testdir()
      cpSync(new URL(`./fixtures/${i}`, import.meta.url), dir, {
        recursive: true,
      })
      chdir(dir)
      stub(process, 'argv', [process.execPath, 'index.js'])
      await mockImport(
        () => import('../src/index.js'),
        [
          [() => import('../src/package.js'), {}],
          [() => import('../src/sources.js'), await freshSources()],
          [() => import('../src/self-link.js'), {}],
          [() => import('../src/unbuilt-imports.js'), {}],
        ],
      )
      const logs = capture(console, 'log')
      const { test: testESM } = await import(
        pathToFileURL(`${dir}/dist/esm/index.js`).href
      )
      const { test: testCJS } = require(`${dir}/dist/commonjs/index.js`)
      await testESM()
      assert.deepEqual(
        logs(),
        i.startsWith('basic')
          ? [['hello']]
          : [['pkg exports', 'node esm'], ['node esm']],
      )
      await testCJS()
      assert.deepEqual(
        logs(),
        i.startsWith('basic')
          ? [['hello']]
          : [['pkg exports', 'node esm'], ['node cjs']],
      )
    })
  }
})

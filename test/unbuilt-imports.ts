import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { rimrafSync } from 'rimraf'
import { assert, cleanup, describe, mockImport, stub, test } from 'ubqtest'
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
      // keep the pjs unmodified
      const f = fileURLToPath(
        new URL(`./fixtures/${i}/package.json`, import.meta.url),
      )
      const dist = fileURLToPath(
        new URL(`./fixtures/${i}/dist`, import.meta.url),
      )
      const pj = JSON.parse(readFileSync(f, 'utf8'))
      cleanup(() => {
        writeFileSync(f, JSON.stringify(pj, null, 2) + '\n')
        rimrafSync(dist)
      })

      chdir(fileURLToPath(new URL('./fixtures/' + i, import.meta.url)))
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
        `./fixtures/${i}/dist/esm/index.js`
      )
      const { test: testCJS } = require(
        `./fixtures/${i}/dist/commonjs/index.js`,
      )
      await testESM()
      assert.deepEqual(
        logs(),
        i.startsWith('basic') ?
          [['hello']]
        : [['pkg exports', 'node esm'], ['node esm']],
      )
      await testCJS()
      assert.deepEqual(
        logs(),
        i.startsWith('basic') ?
          [['hello']]
        : [['pkg exports', 'node esm'], ['node cjs']],
      )
    })
  }
})

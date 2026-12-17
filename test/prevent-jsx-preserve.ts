import { assert, describe, mockImport, test, testdir } from 'ubqtest'
import { capture, chdir, freshSources } from './helpers/index.js'

const run = async (jsx: string | undefined, pkg: object) => {
  chdir(
    testdir({
      'package.json': JSON.stringify(pkg),
      'tsconfig.json': JSON.stringify({ compilerOptions: { jsx } }),
      src: {
        'index.ts': '',
        'el.tsx': '',
        'poly.tsx': '',
        'poly-blah.mts': '',
      },
    }),
  )
  const exits = capture(process, 'exit')
  const errs = capture(console, 'error')
  const { default: preventJSXPreserve } = await mockImport(
    () => import('../src/prevent-jsx-preserve.js'),
    [
      [() => import('../src/console.js'), {}],
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
      [() => import('../src/read-typescript-config.js'), {}],
    ],
  )
  preventJSXPreserve()
  const files = errs()
    .flat()
    .flatMap(s => String(s).match(/^ {2}\.\/src\/.*$/gm) ?? [])
    .map(s => s.trim())
  return { exits: exits(), files }
}

const el = { tshy: { exports: { './el': './src/el.tsx' } } }

describe('ok', () => {
  const ok = { exits: [], files: [] }
  test('other jsx settings', async () => {
    assert.deepEqual(await run(undefined, el), ok)
    assert.deepEqual(await run('react', el), ok)
    assert.deepEqual(await run('react-native', el), ok)
  })
  test('tsx that only other files import', async () => {
    assert.deepEqual(
      await run('preserve', { tshy: { exports: './src/index.ts' } }),
      ok,
    )
  })
})

describe('fail', () => {
  test('exports', async () => {
    const expect = { exits: [[1]], files: ['./src/el.tsx'] }
    assert.deepEqual(await run('preserve', el), expect)
    assert.deepEqual(await run('Preserve', el), expect)
    assert.deepEqual(
      await run('preserve', { tshy: { exports: ['./src/el.*'] } }),
      expect,
    )
  })
  test('imports', async () => {
    assert.deepEqual(
      await run('preserve', { imports: { '#el': './src/el.tsx' } }),
      { exits: [[1]], files: ['./src/el.tsx'] },
    )
  })
  test('dialect override', async () => {
    assert.deepEqual(
      await run('preserve', { tshy: { esmDialects: ['blah'] } }),
      { exits: [[1]], files: ['./src/poly.tsx'] },
    )
  })
})

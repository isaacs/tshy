import { readFileSync } from 'fs'
import { assert, describe, mockImport, stub, test, testdir } from 'ubqtest'
import { capture, chdir, freshSources } from './helpers/index.js'
import type {
  Package,
  TshyConfig,
  TshyConfigMaybeGlobExports,
} from '../src/types.js'

describe('basic parsing cases', () => {
  const cases: [
    config: undefined | TshyConfigMaybeGlobExports,
    sources: string[],
    ok: boolean,
    expect: TshyConfig,
  ][] = [
    [
      undefined,
      [],
      true,
      { exports: { './package.json': './package.json' } },
    ],

    [
      { exports: './src/*' },
      ['./src/index.ts', './src/foo.ts', './src/utils/bar.ts'],
      true,
      {
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './foo': './src/foo.ts',
        },
      },
    ],
    [
      { exports: 'src/*' },
      ['./src/index.ts', './src/foo.ts', './src/utils/bar.ts'],
      true,
      {
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './foo': './src/foo.ts',
        },
      },
    ],
    [
      { exports: ['src/utils/*.ts', './src/index.*'] },
      [
        './src/index.ts',
        './src/utils/baz.js',
        './src/foo.ts',
        './src/utils/bar.ts',
      ],
      true,
      {
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './utils/bar': './src/utils/bar.ts',
        },
      },
    ],

    [
      undefined,
      ['./src/index.ts'],
      true,
      {
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
        },
      },
    ],

    [
      { selfLink: false },
      ['./src/index.ts'],
      true,
      {
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
        },
        selfLink: false,
      },
    ],

    //@ts-expect-error
    [{ dialects: 'yolo' }, [], false, {}],

    [
      { exports: { './blah': { require: './src/notallowed' } } },
      [],
      false,
      {},
    ],

    [
      {
        exclude: ['./src/*.test.ts'],
        exports: { '.': './src/index.ts' },
      },
      ['./src/index.ts'],
      true,
      {
        exclude: ['./src/*.test.ts'],
        exports: { '.': './src/index.ts' },
      },
    ],

    // excluded files are not built, so they are not exported
    [
      { exclude: ['src/**.test.ts'], exports: ['src/*.ts'] },
      ['./src/index.ts', './src/foo.ts', './src/foo.test.ts'],
      true,
      {
        exclude: ['src/**.test.ts'],
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './foo': './src/foo.ts',
        },
      },
    ],
    [
      { exclude: ['./src/**/*.test.ts'], exports: ['src/*.ts'] },
      ['./src/index.ts', './src/foo.ts', './src/foo.test.ts'],
      true,
      {
        exclude: ['./src/**/*.test.ts'],
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './foo': './src/foo.ts',
        },
      },
    ],
    // the name of a folder excludes everything in it, the same as in tsc
    [
      { exclude: ['src/a', './src/b/'], exports: 'src/**/*.ts' },
      [
        './src/index.ts',
        './src/a/x.ts',
        './src/a/deep/x.ts',
        './src/b/x.ts',
        './src/abc.ts',
      ],
      true,
      {
        exclude: ['src/a', './src/b/'],
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
          './abc': './src/abc.ts',
        },
      },
    ],

    //@ts-expect-error
    [{ main: 'blah' }, [], false, {}],

    [
      { bundle: { './min': './index' }, exports: 'src/*.ts' },
      ['./src/index.ts'],
      false,
      {},
    ],

    [
      { bundle: { './min': '.' } },
      ['./src/index.ts'],
      true,
      {
        bundle: { './min': '.' },
        exports: {
          './package.json': './package.json',
          '.': './src/index.ts',
        },
      },
    ],

    //@ts-expect-error
    [{ imports: 'blah' }, [], false, {}],

    //@ts-expect-error
    [{ imports: ['blah'] }, [], false, {}],

    [{ project: 'thisFileDoesNotExist.json' }, [], false, {}],
  ]

  for (const [config, sources, ok, expect] of cases) {
    test(JSON.stringify({ config, sources, ok }), async () => {
      const exits = capture(process, 'exit', () => {
        throw 'exit'
      })

      const pkg: Package = {
        name: 'x',
        version: '1.2.3',
        tshy: config,
      }
      let failMsg: undefined | string = undefined
      const result = (await mockImport(
        () => import('../src/config.js'),
        [
          [() => import('../src/package.js'), { default: pkg as any }],
          [
            () => import('../src/fail.js'),
            {
              default: (m: string) => (failMsg = m),
            },
          ],
          [
            () => import('../src/sources.js'),
            { default: new Set(sources) },
          ],
        ],
      ).catch(er => {
        if (ok) assert.equal(er, undefined, 'did not expect exit')
      })) as typeof import('../src/config.js')
      if (!ok) {
        assert.snapshot(failMsg)
        assert.deepEqual(exits(), [[1]])
      } else {
        assert.deepEqual(result.default, expect)
        assert.equal(failMsg, undefined)
        assert.deepEqual(exits(), [])
      }
    })
  }
})

test('do not clobber glob exports', async () => {
  const pkg: Package = {
    name: 'x',
    version: '1.2.3',
    tshy: {
      selfLink: false,
      dialects: ['esm'],
      exports: 'src/*',
    },
  }

  const dir = testdir({
    'package.json': JSON.stringify(pkg),
    src: {
      'foo.ts': 'console.log("hello from foo")',
      'bar.ts': 'console.log("hello from bar")',
    },
  })
  chdir(dir)
  stub(process, 'argv', [process.execPath, 'index.js'])
  await mockImport(
    () => import('../src/index.js'),
    [
      [() => import('../src/package.js'), {}],
      [() => import('../src/sources.js'), await freshSources()],
    ],
  )
  const result = JSON.parse(readFileSync('./package.json', 'utf8'))
  assert.deepEqual(result.tshy, pkg.tshy)
})

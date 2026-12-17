import type { ConditionalValue, ExportsSubpaths } from 'resolve-import'
import {
  assert,
  beforeAll,
  beforeEach,
  describe,
  env,
  mockImport,
  test,
  testdir,
} from 'ubqtest'
import { chdir, capture } from './helpers/index.js'
import { PolyfillSet } from '../src/polyfills.js'
import type { Package, TshyConfig } from '../src/types.js'

// order is relevant in the exports objects we're snapshotting here, and
// assert.snapshot sorts the keys of an object.
const ordered = (v: unknown) => JSON.stringify(v, null, 2)

const { getImpTarget, getReqTarget } = await mockImport(
  () => import('../src/exports.js'),
  [[() => import('../src/dialects.js'), { default: ['esm', 'commonjs'] }]],
)

const cjs = await mockImport(
  () => import('../src/exports.js'),
  [[() => import('../src/dialects.js'), { default: ['commonjs'] }]],
)
const esm = await mockImport(
  () => import('../src/exports.js'),
  [[() => import('../src/dialects.js'), { default: ['esm'] }]],
)

const p = new Map([
  [
    'cjs',
    Object.assign(new PolyfillSet('commonjs', 'cjs'), {
      map: new Map([['./src/fill-cjs.cts', './src/fill.ts']]),
    }),
  ],
])

test('getImpTarget', () => {
  assert.equal(getImpTarget(undefined), undefined)
  assert.equal(getImpTarget('foo.cts'), undefined)
  assert.equal(getImpTarget({ require: './foo.cts' }), undefined)
  assert.equal(getImpTarget('./src/foo.cts'), undefined)
  assert.equal(getImpTarget({ import: './foo.mts' }), './foo.mts')
  assert.equal(getImpTarget('./src/foo.mts'), './dist/esm/foo.mjs')
  assert.equal(cjs.getImpTarget(undefined), undefined)
  assert.equal(cjs.getImpTarget('foo.cts'), undefined)
  assert.equal(cjs.getImpTarget({ require: './foo.cts' }), undefined)
  assert.equal(cjs.getImpTarget('./src/foo.cts'), undefined)
  assert.equal(cjs.getImpTarget({ import: './foo.mts' }), './foo.mts')
  assert.equal(cjs.getImpTarget('./src/foo.mts'), undefined)
  assert.equal(esm.getImpTarget(undefined), undefined)
  assert.equal(esm.getImpTarget('foo.cts'), undefined)
  assert.equal(esm.getImpTarget({ require: './foo.cts' }), undefined)
  assert.equal(esm.getImpTarget('./src/foo.cts'), undefined)
  assert.equal(esm.getImpTarget({ import: './foo.mts' }), './foo.mts')
  assert.equal(esm.getImpTarget('./src/foo.mts'), './dist/esm/foo.mjs')
})

test('getReqTarget', () => {
  assert.equal(getReqTarget(undefined, p), undefined)
  assert.equal(getReqTarget('foo.cts', p), 'foo.cts')
  assert.equal(getReqTarget('foo.mts', p), undefined)
  assert.equal(getReqTarget({ require: './foo.cts' }, p), './foo.cts')
  assert.equal(getReqTarget('./src/foo.cts', p), './dist/commonjs/foo.cjs')
  assert.equal(getReqTarget({ import: './foo.mts' }, p), undefined)
  assert.equal(getReqTarget('./src/foo.mts', p), undefined)
  assert.equal(cjs.getReqTarget(undefined, p), undefined)
  assert.equal(cjs.getReqTarget('foo.cts', p), 'foo.cts')
  assert.equal(cjs.getReqTarget('foo.mts', p), undefined)
  assert.equal(cjs.getReqTarget({ require: './foo.cts' }, p), './foo.cts')
  assert.equal(
    cjs.getReqTarget('./src/foo.cts', p),
    './dist/commonjs/foo.cjs',
  )
  assert.equal(cjs.getReqTarget({ import: './foo.mts' }, p), undefined)
  assert.equal(cjs.getReqTarget('./src/foo.mts', p), undefined)
  assert.equal(esm.getReqTarget(undefined, p), undefined)
  assert.equal(esm.getReqTarget('foo.cts', p), 'foo.cts')
  assert.equal(esm.getReqTarget('foo.mts', p), undefined)
  assert.equal(esm.getReqTarget({ require: './foo.cts' }, p), './foo.cts')
  assert.equal(esm.getReqTarget({ require: './foo.mts' }, p), './foo.mts')
  assert.equal(esm.getReqTarget('./src/foo.cts', p), undefined)
  assert.equal(esm.getReqTarget({ import: './foo.mts' }, p), undefined)
  assert.equal(esm.getReqTarget('./src/foo.mts', p), undefined)
  assert.equal(
    cjs.getReqTarget('./src/fill-cjs.cts', p),
    './dist/commonjs/fill.js',
  )
})

describe('setting top level main', () => {
  // name, pkg, expect, ok
  const cases: [
    string,
    {
      tshy?: TshyConfig
      exports: Record<string, ConditionalValue>
      main?: string
      module?: string
      types?: string
      type?: string
    },
    {
      main?: string
      module?: string
      types?: string
    },
    boolean,
  ][] = [
    [
      'main defaults true',
      {
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js', types: './r.d.ts' },
      true,
    ],
    [
      'main explicit false, removes',
      {
        tshy: { main: false },
        main: './r.js',
        types: './r.d.ts',
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      {},
      true,
    ],
    [
      'main explicit true',
      {
        tshy: { main: true },
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js', types: './r.d.ts' },
      true,
    ],
    [
      'main commonjs, no types',
      {
        tshy: { main: true },
        exports: {
          '.': {
            require: './r.js',
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js' },
      true,
    ],
    [
      'main=false, not set in pj already',
      {
        tshy: { main: false },
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      {},
      true,
    ],
    [
      'main not set, no commonjs main export',
      {
        tshy: {},
        exports: {
          '.': {
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      {},
      true,
    ],
    [
      'main explicit true, no commonjs module',
      {
        tshy: { main: true },
        exports: {
          '.': {
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      {},
      false,
    ],
    [
      'invalid main commonjs, no exports',
      {
        tshy: { main: true },
        exports: {},
      },
      {},
      false,
    ],
    [
      'module defaults true',
      {
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js', types: './r.d.ts', module: './i.js' },
      true,
    ],
    [
      'module explicit true',
      {
        tshy: { module: true },
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js', types: './r.d.ts', module: './i.js' },
      true,
    ],
    [
      'module explicit false, removes',
      {
        tshy: { module: false },
        main: './r.js',
        types: './r.d.ts',
        exports: {
          '.': {
            require: { types: './r.d.ts', default: './r.js' },
            import: { types: './i.d.ts', default: './i.js' },
          },
        },
      },
      { main: './r.js', types: './r.d.ts' },
      true,
    ],
    [
      'invalid module esm, no exports',
      {
        tshy: { module: true },
        exports: {},
      },
      {},
      false,
    ],
    [
      'type defaults module',
      {
        exports: {},
      },
      {},
      true,
    ],
    [
      'type=commonjs',
      {
        type: 'commonjs',
        exports: {},
      },
      {},
      true,
    ],
    [
      'type=module',
      {
        type: 'module',
        exports: {},
      },
      {},
      true,
    ],
    [
      'invalid type',
      {
        type: 'invalid type',
        exports: {},
      },
      {},
      true,
    ],
  ]

  let exits: () => unknown[][]
  beforeEach(() => {
    exits = capture(process, 'exit', () => false)
  })
  const fails: any[][] = []
  let setMain: typeof import('../src/exports.js').setMain
  beforeAll(async () => {
    ;({ setMain } = await mockImport(
      () => import('../src/exports.js'),
      [
        [
          () => import('../src/fail.js'),
          {
            default: (...a: any[]) => fails.push(a),
          },
        ],
      ],
    ))
  })
  for (const [name, pkg, expect, ok] of cases) {
    test(name, () => {
      const { tshy = {}, type } = pkg
      const { main } = tshy
      setMain(pkg.tshy, pkg as Package & { exports: ExportsSubpaths })
      if (ok) {
        assert.equal(pkg.main, expect.main)
        assert.equal(pkg.types, expect.types)
        assert.equal(pkg.type, type === 'commonjs' ? 'commonjs' : 'module')
        if (main === false) assert.equal(pkg.tshy?.main, main)
      } else {
        assert.deepEqual(exits(), [[1]])
        assert.snapshot(fails)
        fails.length = 0
      }
    })
  }
})

describe('extra dialects', () => {
  const dialectOptions: TshyConfig['dialects'][] = [
    undefined,
    ['commonjs'],
    ['esm'],
  ]
  for (const dialects of dialectOptions) {
    describe(String(dialects), () => {
      const esmDialects = ['deno', 'no-overrides']
      const commonjsDialects = ['blah']
      for (const extras of [true, false]) {
        for (const pkgType of ['commonjs', 'module'] as const) {
          test(`extras=${extras} type=${pkgType}`, async () => {
            const { default: extraDialects } = (await mockImport(
              () => import('../src/exports.js'),
              [
                [
                  () => import('../src/package.js'),
                  {
                    default: {
                      type: pkgType,
                      tshy: {
                        ...(extras && {
                          esmDialects,
                          commonjsDialects,
                        }),
                        sourceDialects: ['my-source'],
                        dialects,
                        exports: {
                          '.': './src/index.ts',
                          './foo': './src/foo.ts',
                        },
                      },
                    } as any,
                  },
                ],
                [
                  () => import('../src/sources.js'),
                  {
                    default: new Set([
                      './src/index.ts',
                      './src/index-blah.ts',
                      './src/index-cjs.cts',
                      './src/index-deno.mts',
                      './src/foo.ts',
                      './src/foo-blah.cts',
                      './src/foo-esm.mts',
                    ]),
                  },
                ],
              ],
            )) as typeof import('../src/exports.js')
            assert.snapshot(ordered(extraDialects))
          })
        }
      }
    })
  }
})

describe('moduleSync', () => {
  const getExports = async (tshy: object, sources: string[]) => {
    const pkg = {
      name: 'x',
      version: '1.2.3',
      type: 'module',
      tshy,
    } as unknown as Package
    await mockImport(
      () => import('../src/exports.js'),
      [
        [() => import('../src/package.js'), { default: pkg as any }],
        [() => import('../src/sources.js'), { default: new Set(sources) }],
      ],
    )
    return pkg
  }
  const esm = {
    types: './dist/esm/index.d.ts',
    default: './dist/esm/index.js',
  }
  const cjs = {
    types: './dist/commonjs/index.d.ts',
    default: './dist/commonjs/index.js',
  }

  test('first condition, same as import', async () => {
    const { exports: exp, main } = await getExports(
      {
        moduleSync: true,
        esmDialects: ['deno'],
        exports: {
          '.': './src/index.ts',
          './c': './src/c.cts',
          './package.json': './package.json',
        },
      },
      ['./src/index.ts', './src/c.cts'],
    )
    const imp = {
      deno: {
        types: './dist/esm/deno/index.d.ts',
        default: './dist/esm/deno/index.js',
      },
      ...esm,
    }
    const expect = {
      '.': { 'module-sync': imp, import: imp, require: cjs },
      './c': {
        require: {
          types: './dist/commonjs/c.d.cts',
          default: './dist/commonjs/c.cjs',
        },
      },
      './package.json': './package.json',
    }
    // the order of the conditions matters
    assert.equal(JSON.stringify(exp), JSON.stringify(expect))
    assert.equal(main, './dist/commonjs/index.js')
  })

  test('esm only', async () => {
    const { exports: exp } = await getExports(
      {
        moduleSync: true,
        dialects: ['esm'],
        exports: { '.': './src/index.ts' },
      },
      ['./src/index.ts'],
    )
    assert.equal(
      JSON.stringify(exp),
      JSON.stringify({ '.': { 'module-sync': esm, import: esm } }),
    )
  })
})

describe('liveDev', () => {
  for (const pkgType of ['commonjs', 'module'] as const) {
    describe(pkgType, () => {
      const pkg: Package = {
        name: 'x',
        version: '1.2.3',
        type: pkgType,
        tshy: {
          liveDev: true,
          dialects: ['commonjs', 'esm'],
          esmDialects: ['deno'],
          commonjsDialects: ['blah'],
          exports: {
            '.': './src/index.ts',
            './package.json': './package.json',
            './foo': './src/foo.mts',
            './foo-cjs': './src/foo.cts',
            './fill': './src/fill.ts',
          },
        },
      }
      const getLiveDev = async () => {
        chdir(
          testdir({
            'package.json': JSON.stringify(pkg),
            src: {
              'index.ts': '',
              'foo.mts': '',
              'foo-deno.mts': '',
              'foo.cts': '',
              'fill.ts': '',
              'fill-cjs.cts': '',
            },
          }),
        )
        return await mockImport(
          () => import('../src/exports.js'),
          [
            [
              () => import('../src/config.js'),
              { default: pkg.tshy as any },
            ],
            [() => import('../src/package.js'), { default: pkg as any }],
            [
              () => import('../src/dialects.js'),
              { default: ['commonjs', 'esm'] },
            ],
            [
              () => import('../src/sources.js'),
              {
                default: new Set([
                  './src/index.ts',
                  './src/foo.mts',
                  './src/foo.cts',
                  './src/fill.ts',
                  './src/fill-cjs.cts',
                ]),
              },
            ],
          ],
        )
      }

      test('no envs', async () => {
        const ld = await getLiveDev()
        assert.equal(ld.getImpTarget('foo.cts'), undefined)
        assert.equal(ld.getImpTarget({ require: './foo.cts' }), undefined)
        assert.equal(ld.getImpTarget('./src/foo.cts'), undefined)
        assert.equal(ld.getImpTarget({ import: './foo.mts' }), './foo.mts')
        // import loads src directly if the source is ESM
        const dir = pkgType === 'module' ? './src' : './dist/esm'
        assert.equal(ld.getImpTarget('./src/foo.mts'), `${dir}/foo.mts`)
        assert.equal(ld.getImpTarget('./src/index.ts'), `${dir}/index.ts`)
        assert.equal(ld.getReqTarget(undefined, p), undefined)
        assert.equal(ld.getReqTarget('foo.cts', p), 'foo.cts')
        assert.equal(ld.getReqTarget('foo.mts', p), undefined)
        assert.equal(
          ld.getReqTarget({ require: './foo.cts' }, p),
          './foo.cts',
        )
        assert.equal(
          ld.getReqTarget('./src/foo.cts'),
          './dist/commonjs/foo.cts',
        )
        assert.equal(
          ld.getReqTarget({ import: './foo.mts' }, p),
          undefined,
        )
        assert.equal(ld.getReqTarget('./src/foo.mts', p), undefined)
        assert.equal(
          ld.getReqTarget('./src/fill-cjs.cts', p),
          './dist/commonjs/fill.ts',
        )
        assert.snapshot(ordered(pkg.exports))
        delete pkg.exports
      })

      for (const c of ['publish', 'pack', 'stage']) {
        test(c, async () => {
          env({ npm_command: c })
          const ld = await getLiveDev()
          // should be the same as not having liveDev: true
          assert.equal(ld.getImpTarget('foo.cts'), undefined)
          assert.equal(
            ld.getImpTarget({ require: './foo.cts' }),
            undefined,
          )
          assert.equal(ld.getImpTarget('./src/foo.cts'), undefined)
          assert.equal(
            ld.getImpTarget({ import: './foo.mts' }),
            './foo.mts',
          )
          assert.equal(
            ld.getImpTarget('./src/foo.mts'),
            './dist/esm/foo.mjs',
          )
          assert.equal(
            ld.getImpTarget('./src/index.ts'),
            './dist/esm/index.js',
          )
          assert.equal(ld.getReqTarget(undefined, p), undefined)
          assert.equal(ld.getReqTarget('foo.cts', p), 'foo.cts')
          assert.equal(ld.getReqTarget('foo.mts', p), undefined)
          assert.equal(
            ld.getReqTarget({ require: './foo.cts' }, p),
            './foo.cts',
          )
          assert.equal(
            ld.getReqTarget('./src/foo.cts'),
            './dist/commonjs/foo.cjs',
          )
          assert.equal(
            ld.getReqTarget({ import: './foo.mts' }, p),
            undefined,
          )
          assert.equal(ld.getReqTarget('./src/foo.mts', p), undefined)
          assert.equal(
            ld.getReqTarget('./src/fill-cjs.cts', p),
            './dist/commonjs/fill.js',
          )
          assert.snapshot(ordered(pkg.exports))
          delete pkg.exports
        })
      }
    })
  }
})

describe('liveDev import target', () => {
  const getExports = async (tshy: object, sources: string[]) => {
    const pkg = {
      name: 'x',
      version: '1.2.3',
      type: 'module',
      tshy: { liveDev: true, exports: { '.': './src/index.ts' }, ...tshy },
    } as unknown as Package
    await mockImport(
      () => import('../src/exports.js'),
      [
        [() => import('../src/package.js'), { default: pkg as any }],
        [() => import('../src/sources.js'), { default: new Set(sources) }],
      ],
    )
    return pkg
  }
  const src = { default: './src/index.ts' }
  const dist = { default: './dist/esm/index.ts' }
  const cjs = { default: './dist/commonjs/index.ts' }

  test('src, but dist for other dialects', async () => {
    const pkg = await getExports({ esmDialects: ['deno'] }, [
      './src/index.ts',
      './src/index-cjs.cts',
    ])
    assert.deepEqual(pkg.exports, {
      '.': {
        import: { deno: { default: './dist/esm/deno/index.ts' }, ...src },
        require: cjs,
      },
    })
    assert.equal(pkg.module, './src/index.ts')
    assert.equal(pkg.main, './dist/commonjs/index.ts')
  })

  test('dist if any file has an esm override', async () => {
    const { exports: exp } = await getExports({}, [
      './src/index.ts',
      './src/other.ts',
      './src/other-esm.mts',
    ])
    assert.deepEqual(exp, { '.': { import: dist, require: cjs } })
  })

  test('no import if there is no esm build', async () => {
    const { exports: exp } = await getExports({ dialects: ['commonjs'] }, [
      './src/index.ts',
    ])
    assert.deepEqual(exp, { '.': { require: cjs } })
  })
})

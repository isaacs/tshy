import { readFileSync } from 'fs'
import {
  assert,
  beforeAll,
  beforeEach,
  describe,
  env,
  mockImport,
  spy,
  test,
} from 'ubqtest'
import type { MockList } from './helpers/index.js'
import { chdir, freshSources, takeArgs } from './helpers/index.js'
import { fileURLToPath } from 'url'
import type { Package } from '../src/types.js'

const pkg = {} as unknown as Package

let builtCommonJS = false
let builtESM = false
let builtLiveCommonJS = false
let builtLiveESM = false
beforeEach(() => {
  builtCommonJS = false
  builtESM = false
  builtLiveCommonJS = false
  builtLiveESM = false
})

const logCall = spy((_msg: string, _args: any[]) => {})
const calls = () => takeArgs(logCall)

const buildMocks = async (
  pkg: Package,
  hasImports = false,
): Promise<MockList> => [
  [
    () => import('../src/unbuilt-imports.js'),
    {
      link: async (...a: any[]) => logCall('imports.link', a),
      unlink: async (...a: any[]) => logCall('imports.unlink', a),
      save: (...a: any[]) => {
        logCall('imports.save', a)
        return hasImports
      },
    },
  ],
  [
    () => import('../src/self-link.js'),
    {
      link: (...a: any[]) => logCall('self-link.link', a),
      unlink: (...a: any[]) => logCall('self-link.unlink', a),
    },
  ],
  [() => import('../src/package.js'), { default: pkg }],
  [() => import('../src/sources.js'), await freshSources()],
  [() => import('../src/bins.js'), { default: () => {} }],
  [
    () => import('../src/build-bundles.js'),
    { default: async () => logCall('build-bundles', []) },
  ],
  [
    () => import('../src/build-commonjs.js'),
    { buildCommonJS: () => (builtCommonJS = true) },
  ],
  [
    () => import('../src/build-live-commonjs.js'),
    { buildLiveCommonJS: () => (builtLiveCommonJS = true) },
  ],
  [
    () => import('../src/build-esm.js'),
    { buildESM: () => (builtESM = true) },
  ],
  [
    () => import('../src/build-live-esm.js'),
    { buildLiveESM: () => (builtLiveESM = true) },
  ],
  [() => import('rimraf'), { rimraf: async () => {} }],
  [() => import('../src/tsconfig.js'), {}],
  [() => import('../src/write-package.js'), { default: () => {} }],
  [() => import('sync-content'), { syncContentSync: () => {} }],
  [
    () => import('../src/console.js'),
    { log: () => {}, debug: () => {}, print: () => {} },
  ],
]

test('default settings', async () => {
  const { default: build } = await mockImport(
    () => import('../src/build.js'),
    await buildMocks(pkg),
  )
  await build()
  assert.equal(builtESM, true)
  assert.equal(builtCommonJS, true)
  assert.equal(builtLiveESM, false)
  assert.equal(builtLiveCommonJS, false)
  assert.snapshot(calls())
})

describe('liveDev', () => {
  beforeAll(() => {
    pkg.tshy = { liveDev: true }
  })
  test('no envs', async () => {
    const { default: build } = await mockImport(
      () => import('../src/build.js'),
      await buildMocks(pkg),
    )
    await build()
    assert.equal(builtESM, false)
    assert.equal(builtCommonJS, false)
    assert.equal(builtLiveESM, true)
    assert.equal(builtLiveCommonJS, true)
    assert.snapshot(calls())
  })
  for (const s of ['pack', 'publish', 'stage']) {
    test(s, async () => {
      env({ npm_command: s })
      const { default: build } = await mockImport(
        () => import('../src/build.js'),
        await buildMocks(pkg),
      )
      await build()
      assert.equal(builtESM, true)
      assert.equal(builtCommonJS, true)
      assert.equal(builtLiveESM, false)
      assert.equal(builtLiveCommonJS, false)
      assert.snapshot(calls())
    })
  }
})

test('build commonjs only', async () => {
  pkg.tshy = { dialects: ['commonjs'] }
  const { default: build } = await mockImport(
    () => import('../src/build.js'),
    await buildMocks(pkg),
  )
  await build()
  assert.equal(builtESM, false)
  assert.equal(builtCommonJS, true)
  assert.snapshot(calls())
})

test('build esm only', async () => {
  pkg.tshy = { dialects: ['esm'] }
  const { default: build } = await mockImport(
    () => import('../src/build.js'),
    await buildMocks(pkg),
  )
  await build()
  assert.equal(builtESM, true)
  assert.equal(builtCommonJS, false)
  assert.snapshot(calls())
})

test('build both', async () => {
  pkg.tshy = { dialects: ['esm', 'commonjs'] }
  const { default: build } = await mockImport(
    () => import('../src/build.js'),
    await buildMocks(pkg),
  )
  await build()
  assert.equal(builtESM, true)
  assert.equal(builtCommonJS, true)
  assert.snapshot(calls())
})

describe('imports linking', () => {
  // make sure one of them doesn't already have a scripts block
  for (const i of ['imports', 'imports-with-star', 'basic']) {
    test(i, async () => {
      chdir(fileURLToPath(new URL('./fixtures/' + i, import.meta.url)))
      const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
      const { default: build } = await mockImport(
        () => import('../src/build.js'),
        await buildMocks(pkg, i.startsWith('imports')),
      )
      await build()
      assert.snapshot(calls())
    })
  }
})

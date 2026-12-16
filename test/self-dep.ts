import { posix as path, resolve } from 'node:path'
import {
  assert,
  beforeAll,
  describe,
  mockImport,
  test,
  testdir,
} from 'ubqtest'
import { chdir, capture, cleanPaths } from './helpers/index.js'
import type { Package } from '../src/types.js'

let mkdirpMade: undefined | string = undefined
const mkdirp = {
  mkdirpSync: () => mkdirpMade,
}
const mkdirpCalls = capture(mkdirp, 'mkdirpSync', mkdirp.mkdirpSync)

import * as FS from 'node:fs'
let symlinkThrow: Error | undefined = undefined
let symlinkThrowAgain: Error | undefined = undefined
const fs = {
  symlinkSync: () => {
    if (symlinkThrow) {
      try {
        throw symlinkThrow
      } finally {
        symlinkThrow = symlinkThrowAgain
        symlinkThrowAgain = undefined
      }
    }
  },
  readlinkSync: FS.readlinkSync,
}
const symlinkCalls = capture(fs, 'symlinkSync', fs.symlinkSync)

const rimraf = {
  rimrafSync: () => {},
}
const rimrafCalls = capture(rimraf, 'rimrafSync', rimraf.rimrafSync)

const { link, unlink } = await mockImport(
  () => import('../src/self-link.js'),
  [
    [() => import('mkdirp'), mkdirp as any],
    [() => import('node:fs'), fs as any],
    [() => import('rimraf'), rimraf as any],
    [() => import('node:path'), path],
  ],
)

test('no pkg name, nothing to do', () => {
  link({} as Package, 'some/path')
  unlink({} as Package, 'some/path')
  assert.deepEqual(symlinkCalls(), [], 'no symlinks')
  assert.deepEqual(rimrafCalls(), [], 'no rimrafs')
  assert.deepEqual(mkdirpCalls(), [], 'no mkdirps')
})

test('no selfLink, nothing to do', () => {
  link({ name: 'name', tshy: { selfLink: false } } as Package, 'some/path')
  unlink(
    { name: 'name', tshy: { selfLink: false } } as Package,
    'some/path',
  )
  assert.deepEqual(symlinkCalls(), [], 'no symlinks')
  assert.deepEqual(rimrafCalls(), [], 'no rimrafs')
  assert.deepEqual(mkdirpCalls(), [], 'no mkdirps')
})

test('try one more time if it fails', () => {
  symlinkThrow = new Error('eexist')
  link({ name: 'name', version: '1.2.3' }, 'some/path')
  assert.snapshot(cleanPaths(symlinkCalls()), 'symlinks')
  assert.snapshot(cleanPaths(rimrafCalls()), 'rimrafs')
  assert.snapshot(cleanPaths(mkdirpCalls()), 'mkdirps')
})

test('throw both times, but accept if best-effort', () => {
  symlinkThrow = new Error('EPERM')
  symlinkThrowAgain = new Error('EPERM')
  link({ name: 'name', version: '1.2.3' }, 'some/path')
  assert.snapshot(cleanPaths(symlinkCalls()), 'symlinks')
  assert.snapshot(cleanPaths(rimrafCalls()), 'rimrafs')
  assert.snapshot(cleanPaths(mkdirpCalls()), 'mkdirps')
})

test('throw both times, but self-link is required', () => {
  symlinkThrow = new Error('EPERM')
  symlinkThrowAgain = new Error('EPERM')
  assert.throws(
    () =>
      link(
        { name: 'name', version: '1.2.3', tshy: { selfLink: true } },
        'some/path',
      ),
    Error,
  )
  assert.snapshot(cleanPaths(symlinkCalls()), 'symlinks')
  assert.snapshot(cleanPaths(rimrafCalls()), 'rimrafs')
  assert.snapshot(cleanPaths(mkdirpCalls()), 'mkdirps')
})

test('link, but no dirs made', () => {
  link({ name: 'name', version: '1.2.3' }, 'some/path')
  unlink({ name: 'name', version: '1.2.3' }, 'some/path')
  assert.snapshot(cleanPaths(symlinkCalls()), 'symlinks')
  assert.snapshot(cleanPaths(rimrafCalls()), 'rimrafs')
  assert.snapshot(cleanPaths(mkdirpCalls()), 'mkdirps')
})

test('made dir, clean up', () => {
  mkdirpMade = 'some'
  link({ name: 'name', version: '1.2.3' }, 'some/path')
  unlink({ name: 'name', version: '1.2.3' }, 'some/path')
  assert.snapshot(cleanPaths(symlinkCalls()), 'symlinks')
  assert.snapshot(cleanPaths(rimrafCalls()), 'rimrafs')
  assert.snapshot(cleanPaths(mkdirpCalls()), 'mkdirps')
})

describe('already in node_modules, do not create link', () => {
  let readlinkCalls: () => unknown[][]
  let dir: string
  beforeAll(() => {
    readlinkCalls = capture(fs, 'readlinkSync', fs.readlinkSync)
    dir = testdir({
      node_modules: {
        installed: { src: {} },
        '@scope': { installed: { src: {} } },
      },
      packages: {
        linked: { src: {} },
        scopelinked: { src: {} },
      },
    })
    const nm = resolve(dir, 'node_modules')
    FS.symlinkSync('../packages/linked', resolve(nm, 'linked'))
    FS.symlinkSync(
      '../../packages/scopelinked',
      resolve(nm, '@scope/linked'),
    )
  })

  const cases: [string, string][] = [
    ['installed', 'node_modules/installed'],
    ['@scope/installed', 'node_modules/@scope/installed'],
    ['linked', 'node_modules/linked'],
    ['@scope/linked', 'node_modules/@scope/linked'],
    ['linked', 'packages/linked'],
    ['@scope/linked', 'packages/scopelinked'],
  ]

  for (const [name, d] of cases) {
    test(d, async () => {
      // need a separate import for each test, because this gets cached
      // to save extra readlink and walkUp calls.
      const { link, unlink } = await mockImport(
        () => import('../src/self-link.js'),
        [
          [() => import('mkdirp'), mkdirp as any],
          [() => import('node:fs'), fs as any],
          [() => import('rimraf'), rimraf as any],
        ],
      )
      chdir(resolve(dir, d))
      link({ name, version: '1.2.3' }, 'src')
      unlink({ name, version: '1.2.3' }, 'src')
      const rl = readlinkCalls()
      if (name.endsWith('linked')) {
        assert.deepEqual(
          rl.pop(),
          [resolve(dir, 'node_modules', name)],
          'found link',
        )
      } else {
        assert.deepEqual(rl, [], 'did not need to check for links')
      }
      assert.deepEqual(symlinkCalls(), [])
      assert.deepEqual(mkdirpCalls(), [])
      assert.deepEqual(rimrafCalls(), [])
    })
  }
})

import {
  assert,
  beforeAll,
  describe,
  mockImport,
  test,
  testdir,
} from 'ubqtest'
import { chdir } from './helpers/index.js'
import type { Package } from '../src/types.js'
import { lstatSync, symlinkSync } from 'node:fs'

describe('linkedAlready=true in nm', () => {
  let dir: string
  beforeAll(() => {
    dir = testdir({ node_modules: { notlink: {}, '@scope': {} } })
    symlinkSync('..', dir + '/node_modules/name')
    symlinkSync('../..', dir + '/node_modules/@scope/name')
  })
  for (const [name, expect] of Object.entries({
    name: true,
    '@scope/name': true,
    'some other thing': false,
  })) {
    test(name, async () => {
      chdir(dir)
      const { linkedAlready } = await mockImport(
        () => import('../src/self-link.js'),
        [[() => import('../src/self-link.js'), {}]],
      )
      const pkg = { name } as unknown as Package
      assert.equal(linkedAlready(pkg), expect)
      // double to verify memoizing
      assert.equal(linkedAlready(pkg), expect)
    })
  }
  test('actually in the package also counts', async () => {
    chdir(dir + '/node_modules/notlink')
    const { linkedAlready } = await mockImport(
      () => import('../src/self-link.js'),
      [[() => import('../src/self-link.js'), {}]],
    )
    const pkg = { name: 'notlink' } as unknown as Package
    assert.equal(linkedAlready(pkg), true)
    // double to verify memoizing
    assert.equal(linkedAlready(pkg), true)
  })
})

describe('link/unlink', () => {
  describe('skip cases', () => {
    const verifyNoLink = async (pkg: Package) => {
      chdir(
        testdir({
          'package.json': JSON.stringify(pkg),
          dist: { esm: {} },
        }),
      )
      const { link, unlink } = await mockImport(
        () => import('../src/self-link.js'),
        [[() => import('../src/self-link.js'), {}]],
      )
      link(pkg, 'dist/esm')
      unlink(pkg, 'dist/esm')
      assert.throws(
        () => lstatSync('dist/esm/node_modules/name'),
        Error,
        'link not created',
      )
    }
    test('selfLink: false', () =>
      verifyNoLink({
        name: 'name',
        tshy: { selfLink: false },
      } as Package))
    test('no name', () =>
      verifyNoLink({ tshy: { selfLink: true } } as Package))
  })

  test('linking', async () => {
    chdir(
      testdir({
        dist: { esm: {} },
      }),
    )
    const pkg: Package = { name: 'x', version: '1.2.3' }
    const { link, unlink } = await mockImport(
      () => import('../src/self-link.js'),
      [[() => import('../src/self-link.js'), {}]],
    )
    link(pkg, 'dist/esm')
    link(pkg, 'dist/esm')
    assert.equal(
      lstatSync('dist/esm/node_modules/x').isSymbolicLink(),
      true,
    )
    unlink(pkg, 'dist/esm')
    unlink(pkg, 'dist/esm')
    assert.throws(() => lstatSync('dist/esm/node_modules/x'), Error)
  })

  test('linking failure, best effort', async () => {
    chdir(
      testdir({
        dist: { esm: {} },
      }),
    )
    const pkg: Package = { name: 'x', version: '1.2.3' }
    const { link } = await mockImport(
      () => import('../src/self-link.js'),
      [
        [
          () => import('node:fs'),
          {
            symlinkSync() {
              throw new Error('nolinky')
            },
          },
        ],
      ],
    )
    link(pkg, 'dist/esm')
    link(pkg, 'dist/esm')
    assert.throws(() => lstatSync('dist/esm/node_modules/x'), Error)
  })
})

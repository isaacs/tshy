import { assert, describe, mockImport, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'
import readTypescriptConfig from '../src/read-typescript-config.js'

test('cached', () => {
  assert.equal(readTypescriptConfig(), readTypescriptConfig())
})

describe('fail to look up config file', () => {
  for (const badpath of ['./notexist.json', 'notexist.json']) {
    test(badpath, async () => {
      const dir = testdir({
        'tsconfig.json': JSON.stringify({
          extends: badpath,
        }),
      })
      chdir(dir)
      const { default: readTypescriptConfig } = await mockImport(
        () => import('../src/read-typescript-config.js'),
        [[() => import('../src/read-typescript-config.js'), {}]],
      )
      assert.throws(() => readTypescriptConfig(), Error)
    })
  }
})

test('invalid data', async () => {
  const dir = testdir({
    'tsconfig.json': JSON.stringify(['this is not valid']),
  })
  chdir(dir)
  const { default: readTypescriptConfig } = await mockImport(
    () => import('../src/read-typescript-config.js'),
    [[() => import('../src/read-typescript-config.js'), {}]],
  )
  assert.throws(() => readTypescriptConfig(), Error)
})

test('project extended configs', async () => {
  const dir = testdir({
    'tsconfig.json': JSON.stringify({
      extends: 'config.json',
    }),
    'config.json': JSON.stringify({
      extends: 'config/tsconfig.json',
    }),
    node_modules: {
      '@scope': {
        config: {
          'base.json': `
          {
            "extends": "./tsconfig",
            // this file has some comments
            "compilerOptions": {
              "newobject": {},
              "nestedObject": { "a": 100, "b": 200, "c": 200, },
              "fromBase": /* a comment here?
                across multiple lines
                so much to say!
              */ true,
              // this get overridden
              "fromPkg": false
            }
          }
          `,
          'tsconfig.json': JSON.stringify({
            extends: '@scope/config/base',
            compilerOptions: {
              nestedObject: { a: 1000, b: 2000, d: 3000 },
              overriddenObject: { deleteme: true },
              fromPkg: true,
            },
          }),
        },
      },
      config: {
        'tsconfig.json': JSON.stringify({
          // tsconfig.json filename is inferred
          extends: '@scope/config',
          compilerOptions: {
            nestedObject: { a: 1, b: 2 },
            overriddenObject: false,
          },
        }),
      },
    },
  })
  chdir(dir)
  const { default: readTypescriptConfig } = await mockImport(
    () => import('../src/read-typescript-config.js'),
    [[() => import('../src/read-typescript-config.js'), {}]],
  )
  assert.deepEqual<unknown>(readTypescriptConfig(), {
    extends: 'config.json',
    compilerOptions: {
      newobject: {},
      nestedObject: { a: 1, b: 2, d: 3000, c: 200 },
      overriddenObject: false,
      fromPkg: true,
      fromBase: true,
    },
  })
})

test('extends array, last one wins', async () => {
  const dir = testdir({
    'tsconfig.json': JSON.stringify({
      extends: ['./a.json', './b.json'],
      compilerOptions: { own: 'own' },
    }),
    'a.json': JSON.stringify({
      extends: './shared.json',
      compilerOptions: { own: 'a', both: 'a', onlyA: 'a', shared: 'a' },
    }),
    'b.json': JSON.stringify({
      extends: './shared.json',
      compilerOptions: { own: 'b', both: 'b', onlyB: 'b' },
    }),
    'shared.json': JSON.stringify({
      compilerOptions: { both: 'shared', shared: 'shared' },
    }),
  })
  chdir(dir)
  const { default: readTypescriptConfig } = await mockImport(
    () => import('../src/read-typescript-config.js'),
    [[() => import('../src/read-typescript-config.js'), {}]],
  )
  assert.deepEqual<unknown>(readTypescriptConfig().compilerOptions, {
    own: 'own',
    both: 'b',
    onlyA: 'a',
    onlyB: 'b',
    shared: 'shared',
  })
})

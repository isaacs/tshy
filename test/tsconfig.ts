import {
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'fs'
import { resolve } from 'path'
import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'

const dir = testdir({
  'package.json': JSON.stringify({
    tshy: {
      exclude: ['./src/**/*.test.ts'],
      esmDialects: ['deno', 'webpack'],
      commonjsDialects: ['webpack'],
    },
  }),
  src: {
    'index.ts': '',
    'index-cjs.cts': '',
    'index-deno.mts': '',
    'index-webpack.ts': '',
  },
})
chdir(dir)

test('with tsconfig.json file', async () => {
  await import('../src/tsconfig.js')

  for (const f of [
    'tsconfig.json',
    '.tshy/build.json',
    '.tshy/commonjs.json',
    '.tshy/esm.json',
  ]) {
    assert.snapshot(
      JSON.parse(readFileSync(resolve(dir, f), 'utf8')),
      f + ' generate everything',
    )
  }

  writeFileSync(
    resolve(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        yolo: '🍑',
        this_data: 'is preserved',
      },
    }),
  )
  unlinkSync(resolve(dir, '.tshy/build.json'))
  writeFileSync(
    resolve(dir, '.tshy/esm.json'),
    'not even json, this gets clobbered',
  )

  await mockImport(
    () => import('../src/tsconfig.js'),
    [[() => import('../src/package.js'), {}]],
  )

  for (const f of [
    'tsconfig.json',
    '.tshy/build.json',
    '.tshy/commonjs.json',
    '.tshy/esm.json',
    '.tshy/esm-deno.json',
    '.tshy/commonjs-webpack.json',
  ]) {
    assert.snapshot(JSON.parse(readFileSync(resolve(dir, f), 'utf8')), f)
  }
})

test('with custom project tsconfig name', async () => {
  renameSync(resolve(dir, 'tsconfig.json'), resolve(dir, 'custom.json'))

  writeFileSync(
    resolve(dir, 'package.json'),
    JSON.stringify({
      tshy: {
        project: 'custom.json',
        esmDialects: ['deno'],
        commonjsDialects: ['webpack'],
      },
    }),
  )

  await mockImport(
    () => import('../src/tsconfig.js'),
    [[() => import('../src/package.js'), {}]],
  )

  assert.throws(() => statSync(resolve(dir, 'tsconfig.json')), {
    code: 'ENOENT',
  })

  for (const f of [
    'custom.json',
    '.tshy/build.json',
    '.tshy/commonjs.json',
    '.tshy/esm.json',
    '.tshy/esm-deno.json',
    '.tshy/commonjs-webpack.json',
  ]) {
    assert.snapshot(JSON.parse(readFileSync(resolve(dir, f), 'utf8')), f)
  }
})

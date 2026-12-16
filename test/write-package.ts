import { readFileSync } from 'fs'
import { resolve } from 'path'
import { assert, mockImport, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'

test('write package.json', async () => {
  const dir = testdir({})
  chdir(dir)
  const { default: writePackage } = (await mockImport(
    () => import('../src/write-package.js'),
    [
      [
        () => import('../src/package.js'),
        {
          default: {
            name: 'some package',
          },
        },
      ],
    ],
  )) as typeof import('../src/write-package.js')

  writePackage()
  assert.deepEqual(
    JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8')),
    { name: 'some package' },
  )
})

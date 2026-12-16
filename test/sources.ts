import { symlinkSync } from 'node:fs'
import { assert, test, testdir } from 'ubqtest'
import { chdir } from './helpers/index.js'

test('find source files, not symlinks', async () => {
  const dir = testdir({
    src: {
      dir: {
        'file.ts': '',
      },
      'file.ts': '',
    },
  })
  symlinkSync('./file.ts', dir + '/src/dir/link')
  chdir(dir)

  const { default: sources } = await import('../src/sources.js')
  assert.deepEqual(
    sources,
    new Set(['./src/dir/file.ts', './src/file.ts']),
  )
})

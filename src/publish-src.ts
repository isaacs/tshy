// The source maps in dist point to the files in src, so src has to be in
// the published package. A "!src" entry in files opts out.
import { minimatch } from 'minimatch'
import { posix } from 'node:path'
import type { Package } from './types.js'

// './src/', '/src', and 'src' all become 'src'
const normalize = (f: string) =>
  posix.join('/', f).slice(1).replace(/\/$/, '')

const getFiles = ({ files }: Package): string[] | undefined =>
  Array.isArray(files)
    ? files.filter(f => typeof f === 'string')
    : undefined

export const optedOut = (pkg: Package) =>
  !!getFiles(pkg)?.some(
    f =>
      f.startsWith('!') &&
      ['src', 'src/**'].includes(normalize(f.slice(1))),
  )

// true if an entry is src, is in src, or is a pattern that matches src
const includesSrc = (files: string[]) =>
  files.some(f => {
    if (f.startsWith('!')) return false
    const [top] = normalize(f).split('/')
    // no top folder means the whole package, such as '.'
    return !top || minimatch('src', top)
  })

export default (pkg: Package, exclude: string[] = []) => {
  const files = getFiles(pkg)
  if (!files || optedOut(pkg) || includesSrc(files)) return
  pkg.files = [
    ...new Set([...files, 'src', ...exclude.map(e => `!${normalize(e)}`)]),
  ]
}

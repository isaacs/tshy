import { resolve } from 'node:path'
import { cleanup, mockImport, spyOn } from 'ubqtest'

const root = resolve(import.meta.dirname, '../..')

/** The mocks of `mockImport`, for a list that more than one test uses. */
export type MockList = Parameters<typeof mockImport>[1]

/**
 * A new instance of src/sources.ts, which lists the files of the working
 * directory when it loads. Use this as its mock: with an empty mock, ubqtest
 * 1.9.0 gives a default export that fails if it is a Set.
 */
export const freshSources = () =>
  mockImport(
    () => import('../../src/sources.js'),
    [[() => import('../../src/sources.js'), {}]],
  )

/** Change the working directory until the test (or the file) ends. */
export const chdir = (dir: string) => {
  const cwd = process.cwd()
  process.chdir(dir)
  cleanup(() => process.chdir(cwd))
}

/** Get the arguments of each call of a spy, and forget the calls. */
export const takeArgs = (s: { calls: { args: unknown[] }[] }): any[][] =>
  s.calls.splice(0).map(({ args }) => args as any[])

/**
 * Replace a method until the test (or the file) ends. Returns a function
 * that does `takeArgs` on the calls of the method.
 */
export const capture = (
  obj: any,
  key: string,
  impl: (...a: any[]) => any = () => {},
) => {
  const s = spyOn(obj, key, impl)
  return () => takeArgs(s)
}

/** Replace the paths that differ between machines, for snapshots. */
export const cleanPaths = (v: unknown): unknown =>
  typeof v === 'string'
    ? v
        .replaceAll(process.execPath, '{NODE}')
        .replaceAll(root, '{CWD}')
        .replace(/\\/g, '/')
    : Array.isArray(v)
      ? v.map(cleanPaths)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v).map(([k, v]) => [k, cleanPaths(v)]),
          )
        : v

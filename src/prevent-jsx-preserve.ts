// With "jsx": "preserve", tsc builds .tsx files to .jsx, but tshy expects
// them to be .js when it writes exports and imports, and when it applies
// dialect overrides.
import config from './config.js'
import * as console from './console.js'
import fail from './fail.js'
import pkg from './package.js'
import polyfills from './polyfills.js'
import readTypescriptConfig from './read-typescript-config.js'

const findTsx = (v: unknown): string[] =>
  typeof v === 'string'
    ? /^(\.\/)?src\/.*\.tsx$/.test(v)
      ? [v]
      : []
    : v && typeof v === 'object'
      ? Object.values(v).flatMap(findTsx)
      : []

export default () => {
  const { jsx } = readTypescriptConfig().compilerOptions
  if (jsx?.toLowerCase() !== 'preserve') return
  const files = new Set([
    ...findTsx(config.exports),
    ...findTsx(pkg.imports),
    ...[...polyfills.values()].flatMap(pf => findTsx([...pf.rmap.keys()])),
  ])
  if (!files.size) return
  fail('"jsx": "preserve" detected')
  console.error(
    `tshy cannot build these files to .jsx, because they are in exports or imports,
or have a dialect override:

${[...files].map(f => `  ${f}`).join('\n')}

To keep the JSX in the output, set "jsx": "react-native" in tsconfig.json. It
does the same as "preserve", but the files are named .js. If you import a file
as "./file.jsx", change it to "./file.js".
`,
  )
  console.print()
  process.exit(1)
}

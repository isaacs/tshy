# 5.1

- Add the `bundle` option, to make a bundle of an export with
  rolldown, and add an export for it.

# 5.0

- Use TypeScript 7 by default. To use another version, add
  `typescript` to the `devDependencies` in your project.
- Remove the `compiler` option, and the dependency on
  `@typescript/native-preview`. tshy ignores the option if it is
  set.
- Add `src` to the `files` list in `package.json` if it is not
  there, with a `!` entry for each pattern in the tshy `exclude`
  config. Turn off `inlineSources` in the build. To opt out of both,
  add `"!src"` to `files`.
- Read all the base configs when `extends` in `tsconfig.json` is an
  array.
- Add the `typescript` option, to name the package that has the `tsc`
  to build with. The default is `typescript`.
- Add the `moduleSync` option, to add a `module-sync` condition to
  exports. Node.js versions that can load ESM with `require()` then
  use the ESM build for both `import` and `require()`.
- Do not add files that match the `exclude` config to `exports` when
  `tshy.exports` is a glob pattern.
- Turn off `liveDev` for `npm stage publish`, the same as for
  `npm publish` and `npm pack`.
- With `liveDev`, point the `import` condition at the files in `src`,
  if the package type is not `commonjs` and there are no `-esm.mts`
  overrides.
- Fix the `types` path in `exports` for `.mts` and `.cts` files in
  custom dialects.
- Use override files, such as `-cjs.cts`, in `liveDev` builds.

# 4.3

- Remove `inlineSources` from the default `tsconfig.json`, and
  recommend `"files": ["dist", "src"]` in `package.json` instead.
  Existing `tsconfig.json` files do not change. If you delete yours
  so that tshy generates a new one, then either add `src` to
  `files`, or set `inlineSources: true`.

# 4.1

- Allow a custom dialect to exist in both `esmDialects` and
  `commonjsDialects`
- Support overriding for default `esm` as well as other dialects,
  by using `-esm.mts` as the suffix.
- Support overrides for both the CommonJS and ESM forms of a
  custom dialect at the same time, using the `-${name}.ts`
  filename suffix.
- Change the arrangement of output in the `dist` folder and
  configurations in the `.tshy` folder, to facilitate dialect
  export conditions that have both CommonJS and ESM forms.
- Support `node` as a custom dialect, so that overrides can be
  created to target Node specifically.

# 4.0

- Start using TypeScript version 6. This is a breaking change
  because it imposes new restrictions on configs and some
  language features. If upgrading causes build failures, the
  easiest fix is to remove your `tsconfig.json` file, so that
  tshy will generate a new one.

# 3.3

- Add `compiler` option to opt into `tsgo` in preview beta

# 3.2

- Ship a minified bundle, so that the load time is significantly
  faster.
- Parse tsconfig files using a JSONC parser and some basic
  `extends` logic, rather than pulling in all of typescript.

# 3.1

- Improve resilience against file locking when removing
  `.tshy-build` temp dir on Windows
- Use the `tsc` binary from the project-local `typescript`
  dependency, if present. (But still do not require it.)

# 3.0

- Drop support for nodes before 20

# 2.0

- No longer create a `source` export automatically
- Limit custom `sourceDialects` exports to only those that match
  the package type. For example, do not export source under a
  `require` condition if the package.json is `"type": "module"`.
- Treat `composite` and `incremental` the same, since `composite`
  implies `incremental`.

# 1.18

- Add `sourceDialects`

# 1.17

- Add `module` field if a top-level `esm` export exists for
  subpath `"."`, and `tshy.module` is not set to false.

# 1.16

- Upgrade to TypeScript 5.5

# 1.15

- Add `liveDev` option
- Add `"source"` export condition

# 1.14

- Do not fail if sourcemaps are not generated
- Support glob patterns in `tshy.exports`
- Add support for TypeScript 5.4

# 1.13

- Take `target` from `tsconfig.json` if present, rather than
  hard-coding in the `build.json` config.
- Find `tsc` where pnpm hides it.

# 1.12

- Respect `package.json` type field if set to `"commonjs"`
- Ignore `package.json` changes in `tshy --watch` if the data
  itself did not change.

# 1.11

- Add support for TypeScript 5.3
- Preserve indentation/newlines in `package.json` files

# 1.10

- Exclude sources from all builds via the `exclude` config
  setting.

# 1.9

- Set a custom tsconfig file via the `project` config setting.

# 1.8

- Support `"incremental": true` tsconfig option, making the build
  directory persistent if there are `*.tsbuildinfo` files
  present.
- Rename build directory from '.tshy-build-tmp' to '.tshy-build',
  since it's not temporary if incremental builds are used.
- Make the `selfLink` best-effort if not explicitly true or
  false.

# 1.7

- Prevent `verbatimModuleSyntax` ts config if building for both
  ESM and CommonJS, as it's fundamentally incompatible
- Add `--watch` option
- Add `--help` option

# 1.6

- put all imports in top-level imports field (2023-10-19)

# 1.5

- Add `tshy.imports` config

# 1.4

- Add `tshy.esmDialects` and `tshy.commonjsDialects` configs
- Use more complete package/import/export types defined by the
  `resolve-import` package

# 1.3

- Default `tshy.main = true` if a `'.'` CommonJS export is
  present

# 1.2

- Initial experimental support for `tshy.main`
- Add `tshy.selfLink` config to suppress the internal symlink

# 1.1

- Add support for local package imports/exports

# 1.0

- Initial version

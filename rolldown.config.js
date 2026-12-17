export default {
  input: 'src/index.ts',
  platform: 'node',
  output: [
    {
      file: `dist/esm/index.min.js`,
      format: 'esm',
      exports: 'named',
      minify: true,
      sourcemap: true,
    },
  ],
}

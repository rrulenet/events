export default {
  entry: {
    index: './src/index.ts',
  },
  clean: true,
  dts: true,
  format: 'esm',
  outDir: 'dist',
  sourcemap: true,
  outputOptions: { sourcemapExcludeSources: true },
};

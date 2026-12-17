export default {
  root: import.meta.dirname,
  cacheDir: './.vitest-cache',
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    pool: 'forks',
    testTimeout: 30000,
    server: {
      deps: {
        inline: true,
      },
    },
  },
  resolve: {
    alias: {
      vitest: 'D:/AnimationEngineProject/out/ekza-studio-lab/apps/web/node_modules/vitest/dist/index.js',
    },
  },
};

import { defineConfig } from 'vite';

// base matches the gh-pages subpath: https://lattymoy.github.io/rhombie-road-source/
import { resolve } from 'node:path';

// Every page entry must be registered here or vite build drops it from dist.
export default defineConfig({
  base: '/rhombie-road-source/',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        walk: resolve(import.meta.dirname, 'walk.html'),
      },
    },
  },
});

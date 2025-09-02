import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/gatekeeper.ts'),
      name: 'gateKeeper',
      fileName: (format) => `gatekeeper.${format}.js`,
      formats: ['es', 'umd']
    },
    rollupOptions: {
      output: {
        globals: {
          // Add any global dependencies here if needed
        }
      }
    },
    minify: 'terser',
    sourcemap: true,
    outDir: 'dist'
  }
})

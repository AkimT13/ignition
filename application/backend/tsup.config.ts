import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    server: 'src/server.ts',
    'scripts/seedDevDemoData': 'src/scripts/seedDevDemoData.ts',
  },
  format: ['esm'],
  outDir: 'dist',
  clean: true,
  bundle: true,
})

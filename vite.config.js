import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'spa',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});

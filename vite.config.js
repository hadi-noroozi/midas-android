import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The Android WebView serves the production bundle from file:///android_asset/.
  // Relative asset URLs are required for that local origin.
  base: './',
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Android WebViewAssetLoader serves APK assets from https://appassets.androidplatform.net/.
  // Root-relative URLs keep /assets and /images aligned with the APK assets directory.
  base: './',
});

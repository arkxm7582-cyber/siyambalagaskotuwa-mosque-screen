import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  base: './',
  build: { target: ['chrome87'], outDir: mode === 'preview1' ? 'dist-single' : 'dist' },
  plugins: [
    react(),
    mode === 'preview1'
      ? viteSingleFile()
      : VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['icon.svg'],
          workbox: { globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'] },
          manifest: {
            name: 'Siyambalagaskotuwa Grand Mosque Display', short_name: 'Mosque Screen',
            display: 'fullscreen', orientation: 'landscape', theme_color: '#06251f', background_color: '#06251f',
            icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
          },
        }),
  ],
}));

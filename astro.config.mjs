import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

/** @type {import('astro').AstroIntegration} */
const emwaveThemeToolbar = {
  name: 'emwave-theme-toolbar',
  hooks: {
    'astro:config:setup': ({ addDevToolbarApp }) => {
      addDevToolbarApp({
        id: 'emwave-theme',
        name: 'Dark Mode',
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
        entrypoint: new URL('./src/dev-toolbar/theme-app.ts', import.meta.url),
      });
    },
  },
};

export default defineConfig({
  output: 'static',
  site: 'https://emwavecalc.example.com',
  integrations: [react(), emwaveThemeToolbar],
  vite: {
    plugins: [tailwindcss()],
  },
});

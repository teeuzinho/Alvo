import { defineConfig } from 'vite';

export default defineConfig({ base: './', define: { __PUSH_KEY__: JSON.stringify(process.env.PUSH_KEY ?? '') }, build: { target: 'es2022', assetsInlineLimit: 4096, modulePreload: false } });

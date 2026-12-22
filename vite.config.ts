import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        // The tunnel connects over IPv4, and `localhost` made Vite listen on IPv6 alone.
        host: '127.0.0.1',
        port: 4320,
        strictPort: true,
        // The Worker runs only in production, where the secret of the Homey client lives.
        proxy: { '/api': { target: 'https://wattson.bmnw.nl', changeOrigin: true } }
    }
});

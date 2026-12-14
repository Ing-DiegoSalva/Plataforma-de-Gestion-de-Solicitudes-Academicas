import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        // Para usar el backend local: VITE_PROXY_TARGET=http://localhost:3000 npm run dev
        target:
          process.env.VITE_PROXY_TARGET ||
          'https://pa4-solicitudes-api.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
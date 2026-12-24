import { defineConfig } from 'vite';
import { phoneRelay } from './vite/phoneRelay.ts';

// Only `npm run dev:phone` opens a port to the local network.
export default defineConfig(({ mode, command }) => ({
  plugins: mode === 'phone' && command === 'serve' ? [phoneRelay()] : [],
}));

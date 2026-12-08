import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  // Pocos procesos a la vez: con muchos, en esta computadora a veces fallaban todos al arrancar.
  test: { include: ['tests/**/*.test.ts'], maxWorkers: 4 },
});

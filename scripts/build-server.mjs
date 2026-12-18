import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'dist-server');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ['electron/server-entry.ts'],
  outfile: 'dist-server/server.cjs',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  sourcemap: false,
  minify: false,
  external: ['better-sqlite3', 'bufferutil', 'utf-8-validate'],
});

console.log('[OK] Servidor desktop empacotado em dist-server/server.cjs');

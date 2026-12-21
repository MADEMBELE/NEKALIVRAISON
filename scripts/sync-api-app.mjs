// Garde la copie Vercel de l'application Express alignee sur la source Firebase.
// Vercel ne compile que les fichiers TypeScript situes dans api/, d'ou la copie.
import { copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
copyFileSync(resolve(root, 'functions/src/app.ts'), resolve(root, 'api/lib/app.ts'));
console.log('api/lib/app.ts synchronise depuis functions/src/app.ts');

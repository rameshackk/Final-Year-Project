/**
 * Builds SkillSwap for Vercel using the Build Output API (v3):
 *   - static web app   -> .vercel/output/static
 *   - Express REST API -> .vercel/output/functions/api.func (one bundled Node function)
 * Run by Vercel as the project's build command (`npm run vercel-build`).
 */
import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const out = path.join(root, '.vercel', 'output');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });

rmSync(out, { recursive: true, force: true });

// 1. shared types + prisma client + web
run('npm run build --workspace=packages/shared-types');
run('npx prisma generate', path.join(root, 'apps/api'));
if (process.env.DATABASE_URL && process.env.SETUP_DB === '1') {
  // create / update tables (additive) on the configured database
  run('npx prisma db push --skip-generate', path.join(root, 'apps/api'));
}
if (process.env.DATABASE_URL && process.env.SEED_ON_BUILD === '1') {
  run('npx tsx prisma/bootstrap.ts', path.join(root, 'apps/api'));
}
run('npx vite build', path.join(root, 'apps/web'));
cpSync(path.join(root, 'apps/web/dist'), path.join(out, 'static'), { recursive: true });

// 2. API function
const fn = path.join(out, 'functions', 'api.func');
mkdirSync(fn, { recursive: true });
await build({
  entryPoints: [path.join(root, 'apps/api/src/vercel/handler.ts')],
  outfile: path.join(fn, 'index.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['@prisma/client', '.prisma/client', 'pino-pretty'],
  footer: { js: 'module.exports = module.exports.default || module.exports;' },
  logLevel: 'info',
});

// Prisma client + query engine travel with the function
const nm = path.join(fn, 'node_modules');
cpSync(path.join(root, 'node_modules/@prisma/client'), path.join(nm, '@prisma/client'), { recursive: true });
const prismaGen = path.join(root, 'node_modules/.prisma/client');
mkdirSync(path.join(nm, '.prisma/client'), { recursive: true });
for (const f of readdirSync(prismaGen)) {
  // keep only the Linux engine used by Vercel to stay under the function size limit
  if (f.endsWith('.node') && !f.includes('rhel-openssl-3.0.x')) continue;
  cpSync(path.join(prismaGen, f), path.join(nm, '.prisma/client', f), { recursive: true });
}
if (existsSync(path.join(root, 'node_modules/@prisma/engines'))) {
  // not needed at runtime
}

writeFileSync(
  path.join(fn, '.vc-config.json'),
  JSON.stringify({ runtime: 'nodejs20.x', handler: 'index.cjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 30 }, null, 2)
);

// 3. routing: /api/* and /health -> function, everything else -> SPA
writeFileSync(
  path.join(out, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api(/.*)?$', dest: '/api' },
        { src: '^/health$', dest: '/api' },
        { handle: 'filesystem' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2
  )
);
console.log('Vercel build output ready in .vercel/output');

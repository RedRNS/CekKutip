/**
 * Server for end-to-end tests and screenshots: the built web app plus the API, with every lookup
 * answered from the recorded cache in apps/web/e2e/cache. No network, no AI key, no contact address.
 *
 * Usage: npx tsx scripts/e2e-server.ts        (builds the web app first)
 *        E2E_SKIP_BUILD=1 npx tsx scripts/e2e-server.ts
 *
 * Re-record the cache after changing the example list:
 *   start a server with RETRIEVAL_CACHE_DIR=apps/web/e2e/cache and no GEMINI_API_KEY,
 *   then run: npx tsx scripts/check-examples.ts <baseUrl> regex
 */
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

if (process.env.E2E_SKIP_BUILD !== '1') {
  // CEKKUTIP_ALLOW_TODO lets this local build pass while site.config.ts still has placeholders.
  execSync('npm run build -w @cekkutip/web', {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, CEKKUTIP_ALLOW_TODO: '1' },
  })
}

Object.assign(process.env, {
  NODE_ENV: 'test',
  PORT: process.env.E2E_PORT ?? '8799',
  // No server AI key, backups included: a key exported in the developer's shell must not leak in.
  GEMINI_API_KEY: '',
  GEMINI_API_KEY_2: '',
  GEMINI_API_KEY_3: '',
  CROSSREF_MAILTO: '',
  OPENALEX_API_KEY: '',
  // The recorded cache holds only the older sources, and replay-only mode fails a request it has not
  // recorded. DOAJ is on by default, so it is switched off here; CORE is off by default, but a CORE_ENABLED
  // exported in the developer's shell must not turn it on. Both are tested with recorded answers in the
  // server tests, not here. A CORE key from the shell is blanked for the same reason as the Gemini keys.
  // The second try of failed lookups waits 3 seconds by default and would slow every spec that shows a failure.
  RETRY_PAUSE_MS: '0',
  DOAJ_ENABLED: 'false',
  CORE_ENABLED: 'false',
  CORE_API_KEY: '',
  RETRIEVAL_CACHE_DIR: fileURLToPath(new URL('../apps/web/e2e/cache', import.meta.url)),
  RETRIEVAL_CACHE_REPLAY_ONLY: 'true',
  RATE_LIMIT_MAX: '100000',
  MAX_REFERENCES: process.env.E2E_MAX_REFERENCES ?? '12',
  STATIC_DIR: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
  LOG_LEVEL: 'warn',
})

await import('../apps/server/src/index.js')

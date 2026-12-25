import { defineConfig } from 'i18next-cli'
// the CLI reads one file per language and namespace; scripts/json.ts writes them from the TypeScript catalogs
export default defineConfig({
  locales: ['en', 'es'],
  extract: { input: ['src/**/*.{ts,tsx}', '../shared/*.tsx'], ignore: ['src/locales/**'], output: '.cli/{{language}}/{{namespace}}.json', defaultNS: 'translation', removeUnusedKeys: true },
})

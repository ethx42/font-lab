/** The catalogs as JSON for i18next-cli: bun json.ts */
for (const l of ['en', 'es']) await Bun.write(`${import.meta.dir}/.cli/${l}/translation.json`, JSON.stringify((await import(`./src/locales/locale-${l}.ts`)).messages, null, 2))

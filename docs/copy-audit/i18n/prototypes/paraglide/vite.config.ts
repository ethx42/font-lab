import { paraglideVitePlugin } from '@inlang/paraglide-js'
import { config } from '../shared/vite'
const perLocale = process.env.PER_LOCALE === '1'
export default config(import.meta.dirname, {
  base: perLocale ? './' : '/',
  plugins: [paraglideVitePlugin({ project: './project.inlang', outdir: './src/paraglide', emitTsDeclarations: true, strategy: ['globalVariable', 'baseLocale'], ...(perLocale && { experimentalPerLocaleBuild: true }) })],
})

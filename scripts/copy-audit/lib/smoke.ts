// bun scripts/copy-audit/lib/smoke.ts [preview]
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchChrome } from './cdp'
import { startLab } from './lab'

const lab = await startLab({ apiPort: 4437, webPort: 5437, web: process.argv[2] === 'preview' ? 'preview' : 'dev' })
try {
  const { page, close } = await launchChrome()
  try {
    await page.goto(lab.web)
    await page.waitFor('document.body.innerText.trim().length > 100', { timeout: 60_000 })
    await Bun.sleep(1500)
    console.log('title:', await page.evaluate('document.title'))
    console.log('viewport:', await page.evaluate('`${innerWidth}x${innerHeight}`'))
    console.log('text:', (await page.evaluate<string>('document.body.innerText')).slice(0, 300))
    console.log('console:', page.consoleMessages())
    const shot = `fontlab-smoke-${Date.now()}.png`
    await page.screenshot(join(tmpdir(), shot))
    console.log('screenshot:', shot)
  } finally {
    await close()
  }
} finally {
  await lab.stop()
}
process.exit(0)

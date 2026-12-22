/** Trial: a book family with its italic. `bun scripts/pruebas/libro.ts [folder]` */
import { openTrial } from './lab'

const t = await openTrial('libro')
try {
  const p = await t.create('Libro de prueba', 'romana', { purpose: 'Libros' }), i = await t.italic(p.id)
  await t.sheet(p.id, 'redonda', { text: 'Hamburgefonstiv' })
  await t.finish(p.id)
} finally { t.close() }

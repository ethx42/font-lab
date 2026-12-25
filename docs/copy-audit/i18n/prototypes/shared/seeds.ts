/** Real sentences from the product, with an English version. `{name}` is text, `{name:number}` a number. */
export type Plural = { one: string; other: string; many?: string }
export type Seed = { area: string; id: string; en: string | Plural | Record<string, string>; es: string | Plural | Record<string, string>; kind?: 'plural' | 'select' }

export const SEEDS: Seed[] = [
  { area: 'common', id: 'close', en: 'Close', es: 'Cerrar' },
  { area: 'common', id: 'open', en: 'Open', es: 'Abrir' },
  { area: 'common', id: 'undo', en: 'Undo', es: 'Deshacer' },
  { area: 'common', id: 'chosen', en: 'Chosen: {name}', es: 'Elegida: {name}' },
  { area: 'trash', id: 'isBack', en: '“{family}” is back.', es: '«{family}» está de vuelta.' },
  { area: 'trash', id: 'alreadyGone', en: '“{family}” is no longer in the trash.', es: '«{family}» ya no está en la papelera.' },
  { area: 'trash', id: 'restoreFailed', en: 'Could not restore “{family}”: {why}', es: 'No se pudo recuperar «{family}»: {why}' },
  { area: 'trash', id: 'moved', en: '“{family}” is in the trash.', es: '«{family}» está en la papelera.' },
  { area: 'trash', id: 'usesLetters', kind: 'plural', en: { one: 'A piece in another project uses its letters and will lose them', other: '{count} pieces in other projects use its letters and will lose them' }, es: { one: 'Una pieza de otro proyecto usa sus letras y se quedará sin ellas', other: '{count} piezas de otros proyectos usan sus letras y se quedarán sin ellas' } },
  { area: 'trash', id: 'erased', kind: 'select', en: { font: 'The typeface has been erased', piece: 'The piece has been erased', project: 'The project has been erased' }, es: { font: 'La fuente se ha borrado y no se puede recuperar', piece: 'La pieza se ha borrado y no se puede recuperar', project: 'El proyecto se ha borrado y no se puede recuperar' } },
  { area: 'review', id: 'accepted', kind: 'select', en: { font: 'Typeface accepted', piece: 'Piece accepted', project: 'Project accepted' }, es: { font: 'Fuente aceptada', piece: 'Pieza aceptada', project: 'Proyecto aceptado' } },
  { area: 'review', id: 'rejected', kind: 'select', en: { font: 'Typeface rejected', piece: 'Piece rejected', project: 'Project rejected' }, es: { font: 'Fuente rechazada', piece: 'Pieza rechazada', project: 'Proyecto rechazado' } },
  { area: 'review', id: 'saved', kind: 'select', en: { font: 'Typeface saved', piece: 'Piece saved', project: 'Project saved' }, es: { font: 'Fuente guardada', piece: 'Pieza guardada', project: 'Proyecto guardado' } },
  { area: 'review', id: 'renamed', kind: 'select', en: { font: 'Typeface renamed', piece: 'Piece renamed', project: 'Project renamed' }, es: { font: 'Fuente renombrada', piece: 'Pieza renombrada', project: 'Proyecto renombrado' } },
  { area: 'review', id: 'duplicated', kind: 'select', en: { font: 'Typeface duplicated', piece: 'Piece duplicated', project: 'Project duplicated' }, es: { font: 'Fuente duplicada', piece: 'Pieza duplicada', project: 'Proyecto duplicado' } },
  { area: 'engine', id: 'coverageToDraw', kind: 'plural', en: { one: '{count} basic letter or figure still to draw', other: '{count} basic letters or figures still to draw' }, es: { one: 'Por dibujar: {count} letra o cifra básica', other: 'Por dibujar: {count} letras o cifras básicas' } },
  { area: 'engine', id: 'coverageMissing', en: 'Basic letters or figures are missing', es: 'Faltan letras o cifras básicas' },
  { area: 'engine', id: 'coverageMissingFix', en: 'Draw the base glyphs before any release.', es: 'Dibuja los glifos base antes de cualquier release.' },
  { area: 'engine', id: 'coverageTarget', en: '{charset} coverage: {have:number}/{want:number}', es: 'Cobertura {charset}: {have:number}/{want:number}' },
  { area: 'engine', id: 'releaseNeedsCore', en: 'Release needs Latin Core', es: 'El release exige Latin Core' },
  { area: 'engine', id: 'currentCharset', en: 'Current character set: {charset}.', es: 'Charset actual: {charset}.' },
  { area: 'engine', id: 'casePairs', en: 'Letters without their upper or lower case partner (breaks text-transform): {letters}', es: 'Letras sin su par mayúscula/minúscula (rompe text-transform): {letters}' },
  { area: 'engine', id: 'ascenderLow', en: 'Ascender below cap height ({master})', es: 'Ascendente < altura de mayúsculas ({master})' },
  { area: 'engine', id: 'ascenderLowDetail', en: 'ascender {ascender:number} < capHeight {capHeight:number}.', es: 'ascender {ascender:number} < capHeight {capHeight:number}.' },
  { area: 'engine', id: 'ascenderLowFix', en: 'Raise the ascender at least to the cap height.', es: 'Sube el ascendente al menos a la altura de mayúsculas.' },
  { area: 'engine', id: 'lineHeight', en: 'Default line height {em:number} em (target ≈ {target:number})', es: 'Interlineado por defecto {em:number} em (objetivo ≈ {target:number})' },
  { area: 'engine', id: 'clip', en: 'The variable font may be clipped', es: 'Riesgo de recorte en la variable' },
  { area: 'engine', id: 'mastersDiffer', en: 'Discrete parameters differ between masters', es: 'Parámetros discretos distintos entre masters' },
  { area: 'engine', id: 'mastersIncompatible', en: 'Masters cannot be interpolated', es: 'Masters incompatibles para interpolar' },
  { area: 'engine', id: 'worst', en: 'Furthest off: {letter}, {units:number} units at {where}.', es: 'Lo que más se aparta: {letter}, {units:number} unidades en {where}.' },
]

/** Nouns of the product, for the plurals. */
export const NOUNS: [id: string, en: [string, string], es: [string, string], feminine: boolean][] = [
  ['letters', ['letter', 'letters'], ['letra', 'letras'], true], ['pairs', ['kerning pair', 'kerning pairs'], ['par de kerning', 'pares de kerning'], false],
  ['masters', ['master', 'masters'], ['master', 'masters'], false], ['proposals', ['proposal', 'proposals'], ['propuesta', 'propuestas'], true],
  ['pieces', ['piece', 'pieces'], ['pieza', 'piezas'], true], ['projects', ['project', 'projects'], ['proyecto', 'proyectos'], false],
  ['points', ['point', 'points'], ['punto', 'puntos'], false], ['warnings', ['warning', 'warnings'], ['aviso', 'avisos'], false],
  ['errors', ['error', 'errors'], ['error', 'errores'], false], ['changes', ['change', 'changes'], ['cambio', 'cambios'], false],
  ['variants', ['variant', 'variants'], ['variante', 'variantes'], true], ['ligatures', ['ligature', 'ligatures'], ['ligadura', 'ligaduras'], true],
  ['children', ['child', 'children'], ['cría', 'crías'], true], ['generations', ['generation', 'generations'], ['generación', 'generaciones'], true],
  ['contours', ['contour', 'contours'], ['contorno', 'contornos'], false], ['axes', ['axis', 'axes'], ['eje', 'ejes'], false],
  ['styles', ['style', 'styles'], ['estilo', 'estilos'], false], ['files', ['file', 'files'], ['archivo', 'archivos'], false],
  ['units', ['unit', 'units'], ['unidad', 'unidades'], true], ['figures', ['figure', 'figures'], ['cifra', 'cifras'], true],
  ['accents', ['accent', 'accents'], ['acento', 'acentos'], false], ['branches', ['branch', 'branches'], ['rama', 'ramas'], true],
]
export const FRAMES: { id: string; en: (one: string, many: string) => Plural; es: (one: string, many: string, f: boolean) => Plural }[] = [
  { id: 'Missing', en: (o, m) => ({ one: `{count} ${o} is missing`, other: `{count} ${m} are missing` }), es: (o, m) => ({ one: `Falta {count} ${o}`, other: `Faltan {count} ${m}` }) },
  { id: 'Selected', en: (o, m) => ({ one: `{count} ${o} selected`, other: `{count} ${m} selected` }), es: (o, m, f) => ({ one: `{count} ${o} ${f ? 'elegida' : 'elegido'}`, other: `{count} ${m} ${f ? 'elegidas' : 'elegidos'}` }) },
  { id: 'NotSaved', en: (o, m) => ({ one: `Could not save {count} ${o}. Try again.`, other: `Could not save {count} ${m}. Try again.` }), es: (o, m) => ({ one: `No se pudo guardar {count} ${o}. Inténtalo de nuevo.`, other: `No se pudieron guardar {count} ${m}. Inténtalo de nuevo.` }) },
  { id: 'Ready', en: (o, m) => ({ one: `{count} ${o} is ready to review`, other: `{count} ${m} are ready to review` }), es: (o, m, f) => ({ one: `{count} ${o} ${f ? 'lista' : 'listo'} para revisar`, other: `{count} ${m} ${f ? 'listas' : 'listos'} para revisar` }) },
]

export type Message = { area: string; id: string; kind: 'plain' | 'vars' | 'plural' | 'select'; en: string | Plural | Record<string, string>; es: string | Plural | Record<string, string> }

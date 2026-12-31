/**
 * The net of `any-order.test.ts`: the dashboard's own persistence against a lab, a disk and a clock of this file, driven by steps.
 * A step is a word, or a word and what it is about, so a list of them is a test and a number draws one. After each step the rules are looked at.
 * Nothing here waits for the machine: time passes only when a step says so, and the product's own waits go by this clock.
 */
import { newProject, type Project } from '@lab/engine'
import { acceptProposal } from './actions'
import { disk, windowId } from './copies'
import { switchProject } from './lettering'
import { backToSaved, backUp, boot, catchUp, openProject, reconnect, recoverSnapshot, resolveConflict, saveNow, startPersistence } from './persistence'
import { useStore, withGlyphEdit } from './store'

const S = useStore, st = () => S.getState()

// ---------- what this file replaces ----------

const GLOBALS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'fetch', 'location', 'history', 'document', 'window', 'EventSource'] as const
const world = globalThis as unknown as Record<string, unknown>
/** All that is put in another's place, each as it is now. */
const inPlace = (): Record<string, unknown> => ({
  ...Object.fromEntries(GLOBALS.map((k) => [k, world[k]])),
  'performance.now': performance.now, 'AbortSignal.timeout': AbortSignal.timeout,
  'console.info': console.info, 'console.warn': console.warn, 'console.error': console.error,
  ...Object.fromEntries(Object.entries(disk).map(([k, v]) => [`disk.${k}`, v])),
})
let before: Record<string, unknown> | null = null
/** What is not as it was before `install`: nothing, once it is uninstalled. */
export const replaced = () => (before ? Object.entries(inPlace()).filter(([k, v]) => v !== before![k]).map(([k]) => k) : ['never installed'])

// ---------- the clock ----------

let now = 1_700_000_000_000, order = 0
type Timer = { at: number; n: number; f: () => void; every?: number }
const timers = new Map<number, Timer>()
const later = (f: () => void, ms = 0, every?: number) => { const n = ++order; timers.set(n, { at: now + Math.max(0, ms), n, f, every }); return n }
const Wall = Date
class Clock extends Wall { constructor(...a: []) { super(...(a.length ? a : [now] as unknown as [])) } static override now() { return now } }
/** All that is ready runs: a macrotask comes after every promise that can go on by itself. */
const drain = async () => { for (let i = 0; i < 2; i++) await new Promise<void>((r) => setImmediate(r)) }
const advance = async (ms: number) => {
  const until = now + ms
  await drain()
  for (;;) {
    const next = [...timers.values()].filter((t) => t.at <= until).sort((a, b) => a.at - b.at || a.n - b.n)[0]
    if (!next) break
    now = Math.max(now, next.at)
    if (next.every) next.at = now + next.every
    else timers.delete(next.n)
    next.f()
    await drain()
  }
  now = until
}

// ---------- the rules ----------

/**
 * 1 the lab is never written over by work made on another document; 2 unsaved work is somewhere that outlives the window (undo does not);
 * 3 a band never offers what the lab never had; 4 clean means equal to the lab, and unsaved work has a visible reason; 5 a band never offers what is already here.
 */
export type Rule = 1 | 2 | 3 | 4 | 5
/** The first time each rule was broken, and how. */
let found = new Map<Rule, string>()
const broke = (rule: Rule, what: string) => { if (!found.has(rule)) found.set(rule, what) }

// ---------- the lab, and the gates its answers wait at ----------

const markOf = (d: unknown) => new Bun.CryptoHasher('sha256').update(JSON.stringify(d)).digest('hex').slice(0, 32)
const work = ({ rev: _, updatedAt: __, ...p }: Project) => JSON.stringify(p)
const lsb = (p: Project | undefined) => p?.glyphEdits?.n?.lsb
/** Which document: its family and designer, and the number another writer leaves on «o», which the steps here never edit. */
const base = (p: Project) => `${p.meta.family}/${p.meta.designer}/${p.glyphEdits?.o?.lsb ?? ''}`
let there: Project, past = new Map<number, Project>(), held = new Map<string, unknown>(), down = false, refuse = false, full = false
/** `consent`: documents the designer saw and chose to write over. `ever`: all the work the lab has had. */
let consent = new Set<string>(), ever = new Set<string>(), tok = 0, dead = 0
/** Work of the designer not yet seen to be safe, by the number that is in it. */
let track = new Set<number>()
/** Work the lab has had: a file replaced there later is not this window losing it. */
let reached = new Set<number>()
/** The browser kept nothing, and the page said so: what is left is this window's, and the designer knows. */
let told = new Set<number | undefined>()
/** The last work a full browser refused. It is told only once the page offers its copy. */
let unkept: number | undefined

type Class = 'put' | 'get' | 'post' | 'disk'
let gates: { of: Class; open: () => void }[] = [], slow = new Set<string>()
/** Waits its turn: `late put` reaches the lab late, `slow put` is answered late. */
const turn = (how: 'late' | 'slow', of: Class, signal?: AbortSignal | null) => (slow.has(`${how} ${of}`) ? new Promise<void>((open, no) => { gates.push({ of, open }); signal?.addEventListener('abort', () => no(signal.reason)) }) : undefined)

/** The number of each document the lab has given, by its mark. */
const numbers = new Map<string, number>()
/** Another document in its place: the history does not hear of it. */
const replace = (p: Project) => { numbers.set(markOf(p), p.rev); there = p; ever.add(work(p)) }
/** A save: the history has it too. */
const store = (p: Project) => { replace(p); past.set(p.rev, p) }
const agent = () => store({ ...there, rev: there.rev + 1, updatedAt: `a${++tok}`, meta: { ...there.meta, designer: `d${tok}` }, glyphEdits: { ...there.glyphEdits, o: { ...there.glyphEdits.o, lsb: tok } } })
const answer = (body: unknown, document?: unknown, status = 200) => ({ ok: status < 400, status, statusText: '', headers: { get: (h: string) => (h === 'x-document-mark' && document ? markOf(document) : null) }, text: async () => JSON.stringify(body) })
const checked = (basedOn: unknown, was?: Project) => ((basedOn !== undefined ? basedOn !== markOf(there) : was && work(was) !== work(there)) ? answer({ error: 'otra', rev: there.rev, mark: markOf(there) }, undefined, 409) : null)
const beta = newProject('b', 'Beta')
/** `said`: the mark the window had when it sent this. Undefined only for unsaved work that does not say what it was made on. */
const lab = (path: string, method: string, body: { project: Project; basedOn?: string }, said: string | null | undefined) => {
  const rev = path.match(/^\/api\/projects\/a\/history\/(\d+)$/)?.[1]
  if (path === '/api/projects') return answer([{ id: 'a', family: there.meta.family }, { id: 'b', family: 'Beta' }])
  if (path === '/api/projects/b') {
    if (method === 'GET') return answer(beta, beta)
    // nothing here edits «Beta»: any other work sent to it is work of another document
    if (work(body.project) !== work(beta)) broke(1, `${base(beta)} written over by ${base(body.project)}`)
    return answer({ rev: 1 })
  }
  if (rev) return past.has(+rev) ? answer({ rev: +rev, project: past.get(+rev) }, past.get(+rev)) : answer({ error: 'no' }, undefined, 404)
  if (path === '/api/projects/a' && method === 'GET') return answer(there, there)
  if (path === '/api/projects/a') {
    if (refuse) return answer({ error: 'no' }, undefined, 400)
    if (body.project.rev !== there.rev) return answer({ error: 'rev conflict', rev: there.rev }, undefined, 409)
    const no = checked(body.basedOn, past.get(there.rev))
    if (no) return no
    // a save that says nothing is looked at too, unless the window itself does not know what its work was made on
    if ((body.basedOn !== undefined || said !== undefined) && base(body.project) !== base(there)) {
      // a choice to write over a document is for the once it is used
      if (!consent.delete(base(there))) broke(1, `${base(there)} written over by ${base(body.project)}`)
    }
    store({ ...body.project, rev: there.rev + 1, updatedAt: `s${there.rev + 1}` })
    // the lab has it, and its history: what becomes of it there is not this window's
    const t = lsb(body.project)
    if (t) { track.delete(t); reached.add(t) }
    return answer(there, there)
  }
  if (path === '/api/proposals/a~P/accept') {
    const no = checked(body.basedOn, past.get(there.rev))
    if (no) return no
    // an accept writes over what is in the lab too: saying nothing, over a document the window has not seen
    if (body.basedOn === undefined && typeof said === 'string' && said !== markOf(there)) broke(1, `${base(there)} written over by an accept that says nothing`)
    agent()
    return answer({ status: 'accepted', project: there }, there)
  }
  if (method !== 'GET') broke(1, `a write the lab does not know: ${method} ${path}`)
  return answer(path === '/api/health' ? { ok: true, readOnly: false } : [])
}
/** The mark the window had when each save was first sent: a retry sends the same body, and by then the window may know more. */
const firstSaid = new Map<string, string | null | undefined>()
const serve = async (url: string, init?: RequestInit) => {
  const path = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0]!, method = init?.method ?? 'GET'
  const of: Class = method === 'PUT' ? 'put' : method === 'POST' ? 'post' : 'get'
  // as it was when sent: at the lab, later, the window may know otherwise
  const sent = method === 'PUT' ? String(init?.body) : ''
  if (sent && !firstSaid.has(sent)) firstSaid.set(sent, st().serverMark)
  const said = sent ? firstSaid.get(sent) : st().serverMark
  // only the reads of the typeface itself wait at a gate
  const aside = path !== '/api/projects/a' && of === 'get'
  if (!aside) await turn('late', of, init?.signal)
  if (down) throw new TypeError('net')
  const a = lab(path, method, init?.body ? JSON.parse(String(init.body)) : undefined, said)
  if (!aside) await turn('slow', of, init?.signal)
  return a
}

// ---------- this browser ----------

const write = async (k: string, v: unknown) => {
  const snap = k.startsWith('snap/')
  if (snap) await turn('slow', 'disk')
  // a full browser takes nothing: neither a snapshot, nor the pending copy, the local one or a mark
  if (full) {
    if (snap) unkept = lsb((v as { project: Project }).project)
    throw new Error('Quota')
  }
  held.set(k, structuredClone(v))
}
const browser: typeof disk = {
  put: write, get: async (k: string) => held.get(k) as never, drop: async (k: string) => void held.delete(k),
  all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)) as never, alive: async () => new Set([windowId]),
  write: async (all) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? browser.drop(k) : browser.put(k, v)) },
  read: async (keys) => keys.map((k) => held.get(k)) as never,
  move: async (from, to) => { const v = held.get(from); if (v !== undefined) held.set(to, v), held.delete(from); return [v, true] },
}
const page = { visibilityState: 'visible', hears: () => {}, addEventListener(_: string, f: () => void) { page.hears = f }, removeEventListener() {} }

// ---------- the steps ----------

const closeDrag = () => st().gestureStart && st().endGesture('n')
const mine = () => { const t = lsb(st().project); if (t && (st().dirty || st().gestureStart)) track.delete(t) }
const put = (t: number, transient = false) => { mine(); st().setGlyphEdit('n', (e) => ({ ...e, lsb: t }), 'n', transient); track.add(t) }
const onA = () => st().project.id === 'a'
/** All that waits is answered, however much each answer asks for. */
const quiet = async () => { slow.clear(); for (let i = 0; i < 40; i++) { await drain(); if (!gates.length) break; gates.splice(0).forEach((g) => g.open()) } }
/** The window goes, and another opens on the same typeface. */
const gone = async () => {
  closeDrag()
  await quiet()
  await advance(500)
  outlives('when the window closed', false)
  const own = `open/a/${windowId}`
  if (held.has(own)) { held.set(`open/a/dead${++dead}`, held.get(own)); held.delete(own) }
  const none = newProject('local', 'x')
  S.setState({ project: none, saved: none, serverRev: 0, serverMark: null, dirty: false, conflict: null, past: [], future: [], snapshots: [], toasts: [], saveError: null, unsaved: null, booted: false, server: 'connecting' })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  void boot()
  await advance(10_000)
  Object.assign(globalThis.location, { hash: '' })
}
const firstOf = (c: string) => { const i = gates.findIndex((g) => g.of === c); if (i >= 0) gates.splice(i, 1)[0]!.open() }
const STEPS: Record<string, (arg: string) => unknown> = {
  edit: () => { closeDrag(); if (onA()) put(++tok) },
  drag: () => { if (onA()) put(++tok, true) },
  drop: () => closeDrag(),
  // a drag that ends where it began
  dropback: () => {
    const g = st().gestureStart
    if (!g) return
    const t = lsb(st().project), n = lsb(g)
    if (t && t !== n) track.delete(t)
    st().edit('n', () => g, { transient: true })
    closeDrag()
    if (n && st().dirty && !reached.has(n)) track.add(n)
  },
  save: () => void saveNow(),
  wait: (ms) => advance(+ms),
  late: (c) => void slow.add(`late ${c}`), slow: (c) => void slow.add(`slow ${c}`),
  // the first one waiting, and those of its kind do not wait any more
  let: (c) => { slow.delete(`late ${c}`); slow.delete(`slow ${c}`); firstOf(c) },
  // the first one only: the next of its kind goes on waiting
  next: firstOf,
  agent, down: () => { down = true }, up: () => { down = false }, refuse: () => { refuse = true }, allow: () => { refuse = false }, full: () => { full = true }, room: () => { full = false },
  // another document with the id: `same`, `lower` or `higher` number. The history of the one before stays; with `-alone` it goes
  swap: (how) => {
    const rev = Math.max(1, there.rev + { lower: -1, same: 0, higher: 1 }[how.split('-')[0] as 'same'])
    if (how.endsWith('-alone')) past.clear()
    replace({ ...newProject('a', `F${++tok}`), rev, updatedAt: `w${tok}` })
  },
  event: () => void catchUp(),
  reconnect: () => void reconnect(), boot: () => void boot(),
  accept: () => { S.setState({ proposals: [{ id: 'a~P', title: 'T' } as never] }); void acceptProposal('a~P') },
  recover: (i) => {
    const s = st().snapshots[+i]
    if (!s || !onA()) return
    if (!s.basis) consent.add(base(st().conflict?.remote ?? st().saved))
    recoverSnapshot(s)
    const t = lsb(s.project)
    if (t) track.add(t)
  },
  undo: () => {
    if (!st().past.length || !onA()) return
    mine()
    consent.add(base(st().saved))
    if (st().saving) consent.add(base(st().project))
    st().undo()
    // what it brings back is unsaved work again, unless the lab has had it
    const t = lsb(st().project)
    if (t && st().dirty && !reached.has(t)) track.add(t)
  },
  mine: () => { const c = st().conflict; if (c) { consent.add(base(c.remote)); void resolveConflict('mine') } },
  theirs: () => { if (st().conflict) void resolveConflict('theirs') },
  // it says it can be undone, and that is where the work is
  tosaved: () => {
    if (!onA() || !st().unsaved || st().conflict) return
    mine()
    // as `undo`: with a save out, what is on screen arrives, and going back writes over it by choice
    if (st().saving) consent.add(base(st().project))
    backToSaved()
  },
  open: (id) => void switchProject(id).catch(() => {}), plain: (id) => void openProject(id).catch(() => {}),
  // what a window that is gone left unsaved, with the mark of what it was made on, or `bare`
  twin: (how) => { const t = ++tok; held.set(`open/a/dead${++dead}`, { at: now, project: withGlyphEdit(there, 'n', { lsb: t }), ...(how !== 'bare' && { mark: markOf(there) }) }); track.add(t) },
  // the browser says the window is closing
  close: async () => { page.visibilityState = 'hidden'; page.hears(); page.visibilityState = 'visible'; await gone() },
  // the power goes, or the browser: nothing hears it
  crash: gone,
}

// ---------- looking at the rules ----------

/** Where a piece of work is: on screen, in the lab or its history, in this browser, or in the window's list of snapshots. */
const somewhere = (t: number, screen: boolean) => {
  const has = (ps: (Project | undefined)[]) => ps.some((p) => lsb(p) === t)
  return has(screen && onA() ? [st().project] : []) || has([there, ...past.values()]) || has([...held].filter(([k]) => /^(snap|open)\/a\//.test(k)).map(([, v]) => (v as { project: Project }).project)) || (screen && has(st().snapshots.map((s) => s.project)))
}
/** Rule 2. `screen`: whether what only this window holds counts. */
const outlives = (when: string, screen = true) => { for (const t of track) if (!somewhere(t, screen) && !told.has(t)) { broke(2, `work #${t} is nowhere ${when}`); track.delete(t) } }
/** Whether this change of the toasts put up an offer of a copy: the last one is an offer, and was not there before. */
export const offersCopy = (toasts: ReturnType<typeof st>['toasts'], was: ReturnType<typeof st>['toasts']) => {
  const last = toasts.at(-1)
  return last?.action?.label === 'Descargar copia' && !was.includes(last)
}
/** Rule 3 holds at every change of the state, not only between steps: a band that is up and gone within a wait is looked at. */
const offered = (s: ReturnType<typeof st>, was: ReturnType<typeof st>) => {
  if (offersCopy(s.toasts, was.toasts) && unkept !== undefined) told.add(unkept), (unkept = undefined)
  // refused by the lab and kept by no browser: the notice says so, stays, and its «Descargar copia» takes what is on screen
  if (s.unsaved && !s.unsaved.kept && !s.conflict) told.add(lsb(s.project))
  const c = st().conflict
  if (c && !ever.has(work(c.remote))) broke(3, `a band offers ${base(c.remote)}, which the lab never had`)
  // and rule 4 in part: a mark names one document, so the window never holds it under another number
  const n = numbers.get(st().serverMark ?? '')
  if (onA() && n !== undefined && n !== st().serverRev) broke(4, `made on rev ${st().serverRev}, and the document of that mark is rev ${n}`)
}
const look = () => {
  const c = st().conflict, its = onA() ? there : st().project.id === 'b' ? beta : null
  if (c && onA() && !st().dirty && !st().gestureStart && markOf(there) === st().serverMark && work(there) === work(st().project)) broke(5, `a band offers rev ${c.remote.rev} over rev ${there.rev}, which is here`)
  if (its && st().server === 'online' && !st().dirty && !st().gestureStart && !st().saving && markOf(its) === st().serverMark && work(its) !== work(st().project)) broke(4, `shown as saved: the lab has #${lsb(its)}, the screen #${lsb(st().project)}`)
}

// ---------- one list, played ----------

const said = (began: number) => JSON.stringify([base(there), there.rev, lsb(there), st().project.id, base(st().project), lsb(st().project), st().serverRev, st().dirty, st().saving, st().server, st().conflict && [base(st().conflict!.remote), st().conflict!.remote.rev], st().saveError, st().snapshots.length, gates.length, [...held.keys()].filter((k) => !k.startsWith('snap')).length, now - began])
export type Played = { found: Map<Rule, string>; trace: string }
/** From one typeface open at revision 5, the steps, and then the lab is there, all is answered and time goes by. */
export const play = async (steps: readonly string[]): Promise<Played> => {
  slow = new Set(); gates = []; found = new Map(); consent = new Set(); ever = new Set(); track = new Set(); told = new Set(); reached = new Set(); unkept = undefined
  firstSaid.clear()
  tok = dead = 0
  down = refuse = full = false
  past = new Map(); held.clear(); numbers.clear()
  const none = newProject('local', 'x')
  store({ ...newProject('a', 'F0'), rev: 5, meta: { ...newProject('a', 'F0').meta, designer: 'd0' } })
  S.setState({ project: none, saved: none, serverRev: 0, serverMark: null, dirty: false, saving: false, conflict: null, saveError: null, unsaved: null, server: 'online', readOnly: false, booted: true, gestureStart: null, past: [], future: [], snapshots: [], toasts: [], proposals: [] })
  void openProject('a')
  await drain()
  await advance(500)
  const began = now, trace: string[] = []
  for (const step of steps) {
    const [name, arg = ''] = step.split(' ') as [string, string?]
    if (!STEPS[name]) throw new Error(`no step «${step}»`)
    await STEPS[name](arg)
    await drain()
    look()
    trace.push(`${step} ${said(began)}`)
  }
  closeDrag()
  down = refuse = full = false
  await quiet()
  await advance(20_000)
  await quiet()
  void catchUp()
  await advance(2_000)
  void saveNow()
  await advance(2_000)
  void catchUp()
  await advance(2_000)
  look()
  outlives('at the end')
  const its = onA() ? there : st().project.id === 'b' ? beta : null
  if (its && !st().conflict && (st().dirty ? !st().saveError : work(its) !== work(st().project))) broke(4, `at the end ${st().dirty ? 'work is unsaved, and nothing says why' : 'the screen is clean, and not what the lab has'} (${st().server})`)
  if (st().saving) broke(4, 'at the end, with everything answered, a save is still out')
  trace.push(`end ${said(began)}` + [...held].map(([k, v]) => ` ${k.startsWith('snap/') ? 'snap' : k}#${lsb(((v as { project?: Project }).project ?? v) as Project)}`).join(''))
  const played = { found, trace: trace.join('\n') }
  // the modules keep what a full browser still owes of «a», and write it when «a» is next copied: written now, the next list starts from nothing
  S.setState({ dirty: false, gestureStart: null, conflict: null })
  void openProject('a')
  await advance(500)
  void backUp()
  await advance(500)
  return played
}

// ---------- chance ----------

const rng = (s: number) => () => ((s = (s + 0x6d2b79f5) | 0), ((t) => (((t = Math.imul(t ^ (t >>> 15), t | 1)), (t ^= t + Math.imul(t ^ (t >>> 7), t | 61))), ((t ^ (t >>> 14)) >>> 0) / 4294967296))(s))
/** Two mixes of steps, a word as often as it is drawn: every step, and the lab often down with windows closing. */
export const MIXES = {
  USUAL: ['edit', 'edit', 'edit', 'drag', 'drag', 'drop', 'dropback', 'save', 'save', 'wait 400', 'wait 900', 'wait 5000', 'agent', 'agent', 'swap same', 'swap lower', 'swap higher', 'swap same-alone', 'event', 'event', 'down', 'up', 'refuse', 'allow', 'reconnect', 'accept', 'recover 0', 'recover 0', 'recover 1', 'undo', 'mine', 'theirs', 'tosaved', 'open b', 'open a', 'close', 'crash', 'twin', 'twin bare', 'late put', 'slow put', 'slow get', 'slow post', 'slow disk', 'let put', 'let put', 'let get', 'let get', 'let post', 'let disk', 'let disk', 'full', 'room'],
  AWAY: ['edit', 'save', 'wait 400', 'wait 9000', 'agent', 'swap same', 'swap higher', 'event', 'down', 'down', 'down', 'up', 'reconnect', 'recover 0', 'recover 0', 'recover 1', 'undo', 'mine', 'theirs', 'close', 'close', 'twin', 'twin', 'twin bare'],
}
export type Mix = keyof typeof MIXES
export const drawn = (seed: number, mix: Mix, length = 22) => { const r = rng(seed), from = MIXES[mix]; return Array.from({ length }, () => from[Math.floor(r() * from.length)]!) }
/** The same list without every step that the rule is broken without. */
export const shortest = async (steps: string[], rule: Rule) => {
  for (let i = 0; i < steps.length; ) {
    const less = steps.filter((_, j) => j !== i)
    if ((await play(less)).found.has(rule)) { steps = less; i = 0 } else i++
  }
  return steps
}

// ---------- in place of the machine ----------

/** Puts the clock, the lab, the disk and the page of this file in the place of the machine's, and starts the persistence on them. Returns the way back. */
export const install = () => {
  before = inPlace()
  const kept = before, had = GLOBALS.filter((k) => k in globalThis), state = S.getState(), timeout = AbortSignal.timeout, perf = performance.now, log = { info: console.info, warn: console.warn, error: console.error }, real = { ...disk }
  let stop = () => {}, unsubscribe = () => {}
  const back = () => {
    unsubscribe()
    stop()
    for (const k of GLOBALS) if (had.includes(k)) world[k] = kept[k]
    else delete world[k]
    performance.now = perf
    AbortSignal.timeout = timeout
    Object.assign(console, log)
    // only what was replaced: a disk that could not be written to is not written to again
    for (const k of Object.keys(real) as (keyof typeof disk)[]) if (disk[k] !== real[k]) Object.assign(disk, { [k]: real[k] })
    timers.clear()
    S.setState(state, true)
  }
  try {
    Object.assign(globalThis, {
      setTimeout: (f: () => void, ms?: number) => later(f, ms), clearTimeout: (n: number) => void timers.delete(n),
      setInterval: (f: () => void, ms: number) => later(f, ms, ms), clearInterval: (n: number) => void timers.delete(n),
      Date: Clock, fetch: serve, location: { hash: '' }, history: { replaceState: () => {} }, document: page, window: { addEventListener: () => {}, removeEventListener: () => {} },
      EventSource: class { close() {} addEventListener() {} },
    })
    performance.now = () => now
    AbortSignal.timeout = (ms) => { const c = new AbortController(); later(() => c.abort(new DOMException('', 'TimeoutError')), ms); return c.signal }
    console.info = console.warn = console.error = () => {}
    Object.assign(disk, browser)
    stop = startPersistence()
    unsubscribe = S.subscribe(offered)
  } catch (error) {
    back()
    throw error
  }
  return back
}

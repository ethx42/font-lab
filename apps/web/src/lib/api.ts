import type { Project } from '@lab/engine'
import type { Composition } from '@lab/lettering'
import { markOf, marked } from './mark'

/** Every assumption about apps/server lives here; parsing is tolerant on purpose. */
const BASE: string = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  constructor(public status: number, public body: unknown, message: string) {
    super(message)
  }
}

/** The server gave no answer in time: a real failure, unlike an abort by the caller (a superseded request). */
export class TimeoutError extends Error {
  override name = 'TimeoutError'
}

/** A request its caller cancelled because a newer one replaced it: never an error to show. */
export const isAbort = (e: unknown) => (e as { name?: unknown } | null)?.name === 'AbortError'

const errMessage = (body: unknown, fallback: string) =>
  typeof body === 'object' && body && ('error' in body || 'message' in body)
    ? String((body as { error?: unknown; message?: unknown }).error ?? (body as { message?: unknown }).message)
    : typeof body === 'string' && body
      ? body.slice(0, 300)
      : fallback

/** What a request that is not read by `req` was refused with. */
const refusedBy = async (res: Response, fallback: string) => {
  const text = await res.text().catch(() => '')
  let body: unknown = text
  try { body = JSON.parse(text) } catch { /* plain text */ }
  return new ApiError(res.status, body, errMessage(body, fallback))
}

/** A name for a request, which is then done once however many times it is sent. `randomUUID` is only there over https or on this computer. */
export const newKey = () => crypto.getRandomValues(new Uint32Array(4)).join('-')

// ---- logging: one line per notable request, every line prefixed so the console can be filtered ----

export type Outcome = number | 'timeout' | 'network' | 'aborted'
export type LogFields = { method: string; path: string; status: Outcome; ms: number; attempt?: number; id?: string }
const SLOW_MS = 3000

export const outcomeOf = (e: unknown): Outcome => (e instanceof ApiError ? e.status : e instanceof TimeoutError ? 'timeout' : isAbort(e) ? 'aborted' : 'network')

// the project, or project/piece, a path is about
const subject = (path: string) => {
  const m = /\/projects\/([^/?]+)(?:\/lettering\/([^/?]+))?/.exec(path)
  if (!m) return undefined
  const [project, piece] = [m[1], m[2] && decodeURIComponent(m[2])]
  return piece && piece !== 'render' && piece !== 'proposals' ? `${decodeURIComponent(project)}/${piece}` : decodeURIComponent(project)
}

// ids come decoded from the path: control characters escaped and the length capped, so one request is one plain line
const logSafe = (s: string) => s.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, encodeURIComponent).slice(0, 200)

export const logApi = (level: 'error' | 'warn' | 'debug', what: string, f: LogFields) =>
  console[level](`[font-lab] ${what}: ${logSafe(f.method)} ${logSafe(f.path)} status=${f.status} ms=${Math.round(f.ms)} attempt=${f.attempt ?? 1} id=${logSafe(f.id ?? subject(f.path) ?? '-')}`)

/** Times one request: failures at error, a 409 (the caller decides) or a slow answer at warn, a superseded one at debug. */
const logged = async <T>(method: string, path: string, attempt: number | undefined, run: () => Promise<{ status: number; value: T }>): Promise<T> => {
  const t0 = performance.now()
  const line = (status: Outcome) => ({ method, path, status, ms: performance.now() - t0, attempt })
  try {
    const { status, value } = await run()
    if (performance.now() - t0 > SLOW_MS) logApi('warn', 'slow response', line(status))
    return value
  } catch (e) {
    const status = outcomeOf(e)
    if (status === 'aborted') logApi('debug', 'superseded', line(status))
    else if (status === 409) logApi('warn', 'rev conflict', line(status))
    else logApi('error', 'request failed', line(status))
    throw e
  }
}

const req = async <T>(path: string, init: RequestInit & { json?: unknown; timeout?: number; attempt?: number } = {}): Promise<T> => {
  const { json, timeout = 15000, attempt, ...rest } = init
  // 0: for as long as the lab takes, which has limits of its own
  const timer = timeout ? AbortSignal.timeout(timeout) : undefined
  return logged(rest.method ?? 'GET', path, attempt, async () => {
    try {
      const res = await fetch(BASE + path, {
        ...rest,
        signal: rest.signal && timer ? AbortSignal.any([rest.signal, timer]) : rest.signal ?? timer,
        headers: { ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...rest.headers },
        body: json !== undefined ? JSON.stringify(json) : rest.body,
      })
      const text = await res.text()
      let body: unknown = text
      try {
        body = text ? JSON.parse(text) : null
      } catch {
        /* plain text body */
      }
      // the lab words this one for programs: whatever shows an error here shows these words
      if (!res.ok) throw new ApiError(res.status, body, res.status === 409 && (body as { mark?: unknown } | null)?.mark ? 'El laboratorio tiene ahora otra versión.' : errMessage(body, `${res.status} ${res.statusText}`))
      // of the document in the answer, which is the answer or is inside it
      const inside = body as { project?: unknown; composition?: unknown } | null, mark = res.headers.get('x-document-mark')
      if (mark) for (const document of [body, inside?.project, inside?.composition]) if (document && typeof document === 'object') marked(document, mark)
      return { status: res.status, value: body as T }
    } catch (e) {
      if (timer?.aborted && !rest.signal?.aborted) throw new TimeoutError(`El servidor no respondió en ${Math.round(timeout / 1000)} s`)
      throw e
    }
  })
}

const pick = <T>(body: unknown, ...keys: string[]): T => {
  if (body && typeof body === 'object') for (const k of keys) if (k in body) return (body as Record<string, T>)[k]
  return body as T
}

/** An upright family and its italic share the token. */
export type Pair = { id: string; half: 'upright' | 'italic' }
export type ProjectSummary = { id: string; family: string; updatedAt?: string; rev?: number; pair?: Pair; /** every master leans */ italic?: boolean; /** its skin leaves it without a variable font */ fixed?: boolean; trouble?: Trouble }
/** Where a damaged document can go back to. With `choices` its files do not tell which revision it was at (`sure`: it was, for certain). `passed`: newer ones that cannot be read. */
export type Recover = { rev: number; at: string; choices?: { rev: number; at: string; message: string; sure: boolean }[]; passed?: number[] }
/** Why a document that is there cannot be opened, in words for the designer. Only `damaged` and `lost` may have a way back, asked for with the `digest` of what was looked at. */
export type Trouble = { kind: 'damaged' | 'lost' | 'newer' | 'unclear' | 'unreadable'; why: string; digest?: string; recover?: Recover }

export type QaIssue = { id: string; status: string; title: string; file?: string; messages: string[] }
export type QaGroup = { group: string; profile?: string; counts: Record<string, number>; issues: QaIssue[]; error?: string }
/** The other half of the family, in the same package. */
export type Companion = { id: string; family: string; rev: number; half: Pair['half'] }
/** `unable`: the checks that could not be made. Of a font whose sanitizer is `unable` nothing is known either, though it says no `pass`. */
export type QaResult = { rev?: number; mark?: string; at?: string; /** of a release that another has replaced */ earlier?: boolean; companion?: Companion; /** what an italic on its own misses */ note?: string; ots: { file?: string; pass?: boolean; unable?: boolean; message?: string }[]; fontbakery: QaGroup[]; unable?: string[] }
export type ReleaseFile = { name: string; bytes: number; kind: string; url: string }
export type ReleaseResult = { rev?: number; mark?: string; at?: string; files: ReleaseFile[]; css: string; specimenUrl?: string; /** characters left out of the files, on an empty canvas */ missing?: string[]; companion?: Companion }
/** As the lab has it: what is `running`, whoever asked for it, with the `key` that stops it, how the `last` one ended (without `key`, a release that a QA made) and the `result` there is. */
export type Told<T> = { running: { key: string; at: string }[]; last?: { key?: string; how: 'done' | 'failed' | 'stopped'; message?: string; at: string; ms?: number }; result?: T }
export type LabWork = { qa: Told<QaResult>; release: Told<ReleaseResult> }
export type AgentStatus = { available: boolean; /** this lab lets an agent apply its changes; if not, they are proposals */ auto?: boolean; provider?: string; model?: string; reason?: string; roles: { id: string; label: string; tools: string[] }[] }
export type HistoryEntry = { rev: number; author?: string; message?: string; at?: string; updatedAt?: string; /** the revision it brought back */ recovers?: number }

export type RawProposal = Record<string, unknown> & { id: string }

const normSummary = (x: Record<string, unknown>): ProjectSummary => ({
  id: String(x.id),
  family: String((x.meta as { family?: string })?.family ?? x.family ?? x.name ?? x.id),
  updatedAt: (x.updatedAt as string) ?? undefined,
  rev: typeof x.rev === 'number' ? x.rev : undefined,
  ...(x.pair ? { pair: x.pair as Pair } : {}),
  ...(x.italic === true && { italic: true }),
  ...(x.fixed === true && { fixed: true }),
  ...(x.trouble ? { trouble: x.trouble as Trouble } : {}),
})

/** A piece of another project that uses a typeface's letters. */
export type Use = { project: string; family: string; name: string }
export type TrashEntry = { entry: string; id: string; family: string; deletedAt: string; pair?: Pair; trouble?: Trouble }

/** `kept`: the damaged file, beside the new one; null when there was none. */
export type Repaired = { from: number; kept: string | null }

/** A character pieces asked for and their letters did not draw. */
export type Encargo = { char: string; pieces: string[]; at: string; status: 'pedido' | 'dibujado' | 'descartado' }

const summaries = async (path: string) => (pick<Record<string, unknown>[]>(await req(path), 'projects', 'items') ?? []).map(normSummary)

export const api = {
  base: BASE,
  health: () => req<{ ok?: boolean; readOnly?: boolean }>('/api/health', { timeout: 2500 }),
  /** Those that can be opened. */
  listProjects: async () => (await summaries('/api/projects')).filter((p) => !p.trouble),
  /** Those that cannot, each with its `trouble`. */
  brokenProjects: async () => (await summaries('/api/projects?all=1')).filter((p) => p.trouble),
  /** On from a revision that can be read, as a new one. `digest`: what the designer was told of; 409 → ApiError when it is something else by now. */
  repair: (id: string, digest: string, rev: number) => req<Repaired>(`/api/projects/${encodeURIComponent(id)}/repair`, { method: 'POST', json: { digest, rev } }),
  /** The letters of a piece as a new typeface project. */
  fromPiece: async (family: string, composition: Composition) => pick<Project>(await req('/api/projects/from-piece', { method: 'POST', json: { family, composition } }), 'project'),
  createProject: async (family: string, start?: string, brief?: Partial<Project['brief']>) => pick<Project>(await req('/api/projects', { method: 'POST', json: { family, start, brief } }), 'project'),
  /** The italic of an upright family, as a new project tied to it. */
  createItalic: (id: string) => req<Project>(`/api/projects/${encodeURIComponent(id)}/italic`, { method: 'POST', json: {} }),
  pair: (id: string, other: string) => req<{ upright: string; italic: string }>(`/api/projects/${encodeURIComponent(id)}/pair`, { method: 'POST', json: { with: other } }),
  getProject: async (id: string) => pick<Project>(await req(`/api/projects/${encodeURIComponent(id)}`), 'project'),
  /** Moves it to the trash; the answer names the entry that brings it back. */
  deleteProject: (id: string) => req<TrashEntry>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE', json: {} }),
  projectUses: async (id: string) => (await req<{ usedBy: Use[] }>(`/api/projects/${encodeURIComponent(id)}/uses`)).usedBy,
  trash: () => req<TrashEntry[]>('/api/trash'),
  trashUses: async (entry: string) => (await req<{ usedBy: Use[] }>(`/api/trash/${encodeURIComponent(entry)}/uses`)).usedBy,
  /** Out of the trash and off the disk: nothing brings it back. */
  erase: (entry: string) => req<TrashEntry>(`/api/trash/${encodeURIComponent(entry)}`, { method: 'DELETE', json: {} }),
  /** One that cannot be opened comes back as it was, with its `trouble`. */
  untrash: (entry: string) => req<{ id: string; trouble?: Trouble }>(`/api/trash/${encodeURIComponent(entry)}/restore`, { method: 'POST', json: {} }),
  /** Returns the new rev and mark. `basedOn`: the mark of the document this work was made on. 409 → ApiError: the lab has another, in body when provided. */
  putProject: async (project: Project, message: string, basedOn?: string | null) => {
    const body = await req<unknown>(`/api/projects/${encodeURIComponent(project.id)}`, { method: 'PUT', json: { project, author: 'designer', message, ...(basedOn && { basedOn }) } })
    const p = pick<Partial<Project> | undefined>(body, 'project')
    const rev = (body as { rev?: number })?.rev ?? p?.rev
    return { rev: typeof rev === 'number' ? rev : project.rev + 1, mark: markOf(body as object | null), project: p && 'masters' in p ? (p as Project) : undefined }
  },
  history: async (id: string) => pick<HistoryEntry[]>(await req(`/api/projects/${encodeURIComponent(id)}/history`), 'history', 'items') ?? [],
  /** The typeface as that save left it. */
  revision: async (id: string, rev: number, timeout?: number) => (await req<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}/history/${rev}`, { timeout })).project,
  restore: async (id: string, rev: number, basedOn?: string | null) => pick<Project>(await req(`/api/projects/${encodeURIComponent(id)}/restore`, { method: 'POST', json: { rev, ...(basedOn && { basedOn }) } }), 'project'),
  /** Real font for FontFace. Sends the local project too so the server can compile unsaved state if it supports it. */
  preview: (project: Project, location: Record<string, number>, signal?: AbortSignal) => {
    const path = `/api/projects/${encodeURIComponent(project.id)}/preview`
    return logged('POST', path, undefined, async () => {
      const t0 = performance.now()
      const res = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ location, project }), signal })
      if (!res.ok) throw await refusedBy(res, `Compilación falló (${res.status})`)
      const buf = await res.arrayBuffer()
      return { status: res.status, value: { buf, ms: Number(res.headers.get('x-preview-ms')) || Math.round(performance.now() - t0) } }
    })
  },
  /** Asks for it by a name, and hears only that it has begun: `work` tells the rest. */
  begin: (work: 'release' | 'qa', id: string, key: string) => req<unknown>(`/api/projects/${encodeURIComponent(id)}/${work}`, { method: 'POST', json: { wait: false }, headers: { 'idempotency-key': key } }),
  work: (id: string) => req<LabWork>(`/api/projects/${encodeURIComponent(id)}/work`),
  /** `asked`: false when the lab does not have that one, or not yet. */
  stopWork: (work: 'release' | 'qa', id: string, key: string) => req<{ asked?: boolean } | null>(`/api/projects/${encodeURIComponent(id)}/${work}/stop`, { method: 'POST', json: { key, wait: false } }),
  proposals: async (id: string) => pick<RawProposal[]>(await req(`/api/projects/${encodeURIComponent(id)}/proposals`), 'proposals', 'items') ?? [],
  reject: (pid: string) => req<unknown>(`/api/proposals/${encodeURIComponent(pid)}/reject`, { method: 'POST', json: {} }),
  /** An ordinary proposal from the dashboard (the Criadero): the designer accepts or rejects it like any other. */
  propose: (id: string, body: { author: string; title: string; rationale: string; patch: unknown }) => req<RawProposal>(`/api/projects/${encodeURIComponent(id)}/proposals`, { method: 'POST', json: body }),
  agentRun: (projectId: string, goal: string, mode: 'propose' | 'auto', role?: string) => req<Record<string, unknown>>('/api/agent/run', { method: 'POST', json: { projectId, goal, mode, role }, timeout: 30000 }),
  agentStatus: () => req<AgentStatus>('/api/agent/status', { timeout: 4000 }),
  agentStop: (runId: string) => req<unknown>(`/api/agent/runs/${encodeURIComponent(runId)}/stop`, { method: 'POST', json: {} }),
  /** `basedOn`: the mark of the typeface on screen; 409 → ApiError when the lab has another. `key`: its name, to ask again */
  accept: (pid: string, basedOn: string | null | undefined, key: string) => req<{ proposal?: RawProposal; project?: Project }>(`/api/proposals/${encodeURIComponent(pid)}/accept`, { method: 'POST', json: { ...(basedOn && { basedOn }) }, headers: { 'idempotency-key': key } }),
  fileUrl: (url: string) => (url.startsWith('http') ? url : BASE + url),
  lettering: {
    encargos: (letters: string) => req<Encargo[]>(`/api/encargos/${encodeURIComponent(letters)}`),
    markEncargo: (letters: string, char: string, status: 'pedido' | 'descartado') => req<Encargo[]>(`/api/encargos/${encodeURIComponent(letters)}`, { method: 'POST', json: { char, status } }),
    list: (id: string, signal?: AbortSignal) => req<LetteringSummary[]>(`/api/projects/${encodeURIComponent(id)}/lettering`, { signal }),
    get: (id: string, name: string, signal?: AbortSignal) => req<Composition>(`/api/projects/${encodeURIComponent(id)}/lettering/${encodeURIComponent(name)}`, { signal }),
    /** checked by rev and by `basedOn`, the mark of the piece these edits were made on (null: there was none): 409 → ApiError whose body carries the current rev */
    put: (id: string, comp: Composition, message: string, attempt?: number, basedOn?: string | null) => req<Composition>(letteringPath(id, comp.name), { method: 'PUT', json: { composition: comp, author: 'designer', message, basedOn }, attempt }),
    history: (id: string, name: string) => req<HistoryEntry[]>(`${letteringPath(id, name)}/history`),
    revision: async (id: string, name: string, rev: number) => (await req<{ composition: Composition }>(`${letteringPath(id, name)}/history/${rev}`)).composition,
    repair: (id: string, name: string, digest: string, rev: number) => req<Repaired>(`${letteringPath(id, name)}/repair`, { method: 'POST', json: { digest, rev } }),
    render: (id: string, body: { composition: Composition; format: 'svg' | 'png' | 'pdf'; width?: number }, signal?: AbortSignal) => {
      const path = `/api/projects/${encodeURIComponent(id)}/lettering/render`
      return logged('POST', path, undefined, async () => {
        const res = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
        if (!res.ok) throw await refusedBy(res, `Render falló (${res.status})`)
        return { status: res.status, value: { blob: await res.blob(), ms: Number(res.headers.get('x-render-ms')) || 0 } }
      })
    },
    proposals: (id: string, signal?: AbortSignal) => req<LetteringProposal[]>(`/api/projects/${encodeURIComponent(id)}/lettering/proposals?status=open`, { signal }),
    /** `rev` and `basedOn`: the piece as it is on screen (0 and null when there is none); 409 → ApiError when the saved one is another. `key`: its name, to ask again */
    accept: (pid: string, rev: number, basedOn: string | null | undefined, key: string) => req<{ composition: Composition }>(`/api/lettering-proposals/${encodeURIComponent(pid)}/accept`, { method: 'POST', json: { rev, basedOn }, headers: { 'idempotency-key': key } }),
    /** How a proposal stands, whether it is still open or not. */
    stands: async (id: string, pid: string) => (await req<LetteringProposal[]>(`/api/projects/${encodeURIComponent(id)}/lettering/proposals`)).find((p) => p.id === pid)?.status,
    reject: (pid: string) => req<unknown>(`/api/lettering-proposals/${encodeURIComponent(pid)}/reject`, { method: 'POST', json: {} }),
    /** compose_lettering through the shared tool contract, always as a proposal; its preview render can take seconds (rd) */
    propose: (id: string, input: { name: string; patch: Record<string, unknown>; title: string; rationale: string }) =>
      req<{ text: string; data?: { proposalId?: string } }>('/api/tools/compose_lettering', { method: 'POST', json: { projectId: id, input, mode: 'propose', author: 'designer' }, timeout: 60000 }),
  },
}

/** Refused because the lab has another document in the place of the one it was made on. */
/** The lab has it, and cannot open it: its message says why. */
export const isTroubled = (e: unknown) => e instanceof ApiError && !!(e.body as { trouble?: unknown } | null)?.trouble
export const isReplaced = (e: unknown) => e instanceof ApiError && e.status === 409 && !!(e.body as { mark?: unknown } | null)?.mark

export const letteringPath = (id: string, name: string) => `/api/projects/${encodeURIComponent(id)}/lettering/${encodeURIComponent(name)}`

export type LetteringSummary = { name: string; text: string; source: Composition['source']; finish: string; rev: number; updatedAt?: string; trouble?: Trouble }
export type LetteringProposal = { id: string; name: string; author: string; title: string; rationale: string; composition: Composition; baseRev: number; status: string; createdAt: string }

export type ServerEvent = { type: string; data: Record<string, unknown> }

const EVENT_NAMES = [
  'project:updated', 'project:created', 'project:deleted', 'project:restored', 'project:paired', 'proposal:created', 'proposal:updated', 'proposal:accepted', 'proposal:rejected',
  'agent:start', 'agent:text', 'agent:tool', 'agent:tool_result', 'agent:done', 'agent:stopped', 'agent:error',
  'work:changed',
  'lettering:updated', 'lettering:proposal', 'lettering:proposal-accepted', 'lettering:proposal-rejected',
]

/** The server sends a ping every 15 s. Past two of them the line is dead even if it looks open: the dev proxy never closes it. */
export const SILENCE = { ms: 35_000 }

/** One SSE connection: named events and plain `message` events carrying `{type, ...}`. */
const openEvents = (onEvent: (e: ServerEvent) => void, onState: (open: boolean) => void) => {
  let es: EventSource | null = null
  let closed = false
  let retry: ReturnType<typeof setTimeout> | undefined, silence: ReturnType<typeof setTimeout> | undefined
  const parse = (raw: string) => {
    try {
      return JSON.parse(raw) as Record<string, unknown>
    } catch {
      return { raw } as Record<string, unknown>
    }
  }
  const lost = (wait: number) => {
    clearTimeout(silence)
    onState(false)
    es?.close()
    retry = setTimeout(open, wait)
  }
  const alive = () => {
    clearTimeout(silence)
    silence = setTimeout(() => lost(0), SILENCE.ms)
  }
  const open = () => {
    if (closed) return
    es = new EventSource(`${BASE}/api/events`)
    alive()
    es.onopen = () => (alive(), onState(true))
    es.onerror = () => lost(3000)
    es.addEventListener('ping', alive)
    es.onmessage = (m) => {
      alive()
      const data = parse(m.data)
      const type = String(data.type ?? data.event ?? 'message')
      onEvent({ type, data: (data.data as Record<string, unknown>) ?? data })
    }
    for (const name of EVENT_NAMES) es.addEventListener(name, (m) => (alive(), onEvent({ type: name, data: parse((m as MessageEvent).data) })))
  }
  open()
  return () => {
    closed = true
    clearTimeout(retry)
    clearTimeout(silence)
    es?.close()
  }
}

type Shared = { event: ServerEvent } | { open: boolean; reply?: true } | { ask: true }

/**
 * Server events with one connection for all the tabs of this browser: over HTTP/1.1 it allows six per server, and each tab
 * used to hold one for good, so a few open tabs left none for renders. The tab that holds the lock listens and passes on
 * what it hears; when it closes, the next one takes over. Every `onState(true)` means events may have
 * been missed until then (a late start, a reconnection or a takeover).
 */
export const connectEvents = (onEvent: (e: ServerEvent) => void, onState: (open: boolean) => void) => {
  if (!('locks' in navigator) || !('BroadcastChannel' in globalThis)) return openEvents(onEvent, onState)
  const name = `fontlab-events ${BASE}`, channel = new BroadcastChannel(name), left = new AbortController()
  let leading = false, live = false, told = false
  const state = (open: boolean) => {
    live = open
    channel.postMessage({ open } satisfies Shared)
    onState(open)
  }
  channel.onmessage = ({ data }: MessageEvent<Shared>) => {
    if ('ask' in data) return void (leading && channel.postMessage({ open: live, reply: true } satisfies Shared))
    if (leading) return
    if ('event' in data) return onEvent(data.event)
    // the answer to a tab that just opened: the others already know
    if (data.reply && told) return
    told = true
    onState(data.open)
  }
  channel.postMessage({ ask: true } satisfies Shared)
  navigator.locks
    .request(name, { signal: left.signal }, () => new Promise<void>((release) => {
      if (left.signal.aborted) return release()
      leading = true
      const close = openEvents((event) => (channel.postMessage({ event } satisfies Shared), onEvent(event)), state)
      left.signal.addEventListener('abort', () => (close(), release()), { once: true })
    }))
    .catch(() => {})
  return () => {
    left.abort()
    channel.close()
  }
}

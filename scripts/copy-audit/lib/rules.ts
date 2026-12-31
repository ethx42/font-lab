/** What each literal is. Rules are data, read in order, nearest sink first; a literal that no rule knows makes the run fail. */
import { LETTER, type Lit } from './parse'

export type Kind = 'label' | 'button' | 'heading' | 'option' | 'tooltip' | 'aria-label' | 'placeholder' | 'toast' | 'dialog' | 'status' | 'empty-state' | 'error' | 'warning' | 'check' | 'judge-sentence' | 'hint' | 'description' | 'shortcut' | 'document-title' | 'export' | 'history-message' | 'generated-project-data' | 'agent-tool-description' | 'agent-prompt' | 'agent-result' | 'log' | 'sample-text' | 'other'
export type Verdict = { kind: Kind } | { skip: Skip }

export const SKIPS = {
  'import-specifier': 'names a module, package or worker file',
  'type-position': 'a literal inside a type: it does not exist at run time',
  'object-key': 'names a property, a map key or an index, never its value',
  'comparison-operand': 'only compared with; one that reads a sentence is listed in `logicReaders` and linked to the rows it reads',
  'condition': 'only tested for being there',
  'jsx-whitespace': 'white space between elements',
  'no-letters': 'empty, or only separators, digits and punctuation, and not values joined into a phrase that a person reads',
  'css-class': 'class names',
  'css-value': 'inline style, colour, font stack or a CSS rule written by code',
  'dom-attribute': 'an attribute or property the browser reads, not a person',
  'locale-format': 'a locale or an option of a date or number format; every use is listed in `localeFixes`',
  'dom-event-name': 'an event, message or channel name',
  'dom-selector': 'a selector, tag or namespace for the DOM',
  'svg-path-data': 'path commands, transforms and other numbers with letters',
  'markup': 'tags with no text of their own; any text inside is a row of its own',
  'url/path': 'a route, URL, file name or folder',
  'http-header': 'a header, method or content type',
  'env-variable': 'names an environment variable or a value it takes',
  'storage-key': 'a key in the browser storage, a cache or a lock',
  'regex-source': 'flags or source of a regular expression',
  'string-operation': 'what a split, replace, pad or join works with',
  'literal-union': 'the type checker expects one of a closed set of keys here',
  'known-key': 'a bare word that the code uses elsewhere as a key: type member, object key or comparison',
  'identifier': 'an id, tag, knob or tool name that travels as data and is matched exactly',
  'glyph-data': 'names of glyphs, their parts, knobs, OpenType tags and other ids that the engines pass around; they are keys, and screens show the label',
  'seed-name': 'names a stream of random numbers',
  'opentype-code': 'feature code, table tags and values for the font compiler',
  'pdf-syntax': 'operators and objects of a PDF file',
  'process-argument': 'a command line or protocol word for a child process',
  'protocol-field': 'a field name or fixed value of a request, response or message between processes',
  'model-id': 'a model or provider identifier sent to an API',
  'html-attribute': 'an attribute of index.html that the browser reads',
  'python-data': 'a key, path, table tag, flag or format of the font compiler; what it raises, prints or writes in the name table is inventoried',
  'python-docstring': 'documentation in the source of the pipeline',
} as const
export type Skip = keyof typeof SKIPS

const text = (kind: Kind): Verdict => ({ kind }), skip = (s: Skip): Verdict => ({ skip: s })
/** `where` is read against the whole chain of sinks, nearest first (`prop:text < call:toast#0`); `file` and `content` narrow it. */
type Rule = [where: RegExp, verdict: Verdict, file?: RegExp | null, content?: RegExp]

const TOKEN = /^[A-Za-z_$~][\w.:+$~-]*$/

/** Decided by syntax alone: the value cannot reach a reader from here. */
const SYNTAX: Rule[] = [
  [/^import\b|^call:import#0/, skip('import-specifier')],
  [/^type\b/, skip('type-position')],
  [/^key\b/, skip('object-key')],
  [/^(compare|case)\b/, skip('comparison-operand')],
  [/^test\b/, skip('condition')],
  [/^call:(includes|startsWith|endsWith|indexOf|lastIndexOf)#0|^on:(includes|indexOf|lastIndexOf|has|some|every|findIndex|length)\b/, skip('comparison-operand')],
  [/^call:(split|replace|replaceAll|match|matchAll|localeCompare|normalize)#0/, skip('string-operation')],
  [/^(call|new):RegExp#\d/, skip('regex-source')],
  [/^attr:(className|class)\b/, skip('css-class')],
  [/^attr:style\b|< attr:style\b/, skip('css-value')],
  [/^attr:(d|viewBox|transform|points|fill|stroke\w*|gradient\w*|offset|stopColor|filter|clipPath|mask|preserveAspectRatio|textAnchor|dominantBaseline|vectorEffect|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|dx|dy)$/, skip('svg-path-data')],
  [/^attr:(id|key|role|type|htmlFor|name|width|height|href|src|rel|target|lang|spellCheck|autoComplete|inputMode|pattern|draggable|tabIndex|step|min|max|size|download|accept|method|enterKeyHint|dir|scope|value|part)$/, skip('dom-attribute')],
  [/^attr:(aria-(?!label$|description$|valuetext$|roledescription$|placeholder$)[\w-]+|data-[\w-]+)/, skip('dom-attribute')],
  [/^html-attr:/, skip('html-attribute')],
  [/^py:docstring/, skip('python-docstring')],
]

/** Places that show or say whatever they receive. */
const SHOWN: Rule[] = [
  [/^attr:(title|resetTitle)$/, text('tooltip')],
  [/^attr:(aria-(label|description|valuetext|roledescription)|alt)$/, text('aria-label')],
  [/^attr:(placeholder|aria-placeholder)$/, text('placeholder')],
  [/^css:content/, text('other')],
  [/^html:title/, text('document-title')],
  [/^html:/, text('other')],
  [/^assign:title$/, text('document-title'), /^apps\/web/],
]

const GEOMETRY = /^packages\/(engine\/src\/(glyphs|styles|complete|perception|spacing)\/|engine\/src\/(kerning|italic|marks|own-glyphs|charset|supports|build|stroke|skeleton|ir|breed-font|judge|checks|project|libraries|drawing|drawing-lint)\.ts|lettering\/src\/(liquid|organic|osario|menguante|skins)\/|lettering\/src\/(connector|rd|cppn|field|brush|geom|liquid-finish|material|noise|metrics|compose|engine-adapter|layout|breed-organic|breed-liquid|breed|starts)\.ts)/
/** A knob or control glyph where only code reads it. */
const GLYPH = /^(\.?[A-Za-z]{1,2}|[a-zA-Z]+\.(ss\d\d|sc|alt|\w+)|@?K[RL][_:]\S*|\{[^}]+\}|[@.]\S+)$/

/** Names of glyphs, parts and knobs: one lower-case word, or a capital and its accent. */
const GLYPH_NAME = /^([a-z][a-zA-Z\d]*|[A-Z]{1,2}(acute|grave|circumflex|tilde|dieresis|ring|caron|cedilla|ogonek|macron|breve|dotaccent|commaaccent|croat|slash|hungarumlaut|horn|bar|uro)|[A-Z]{3,}\d*)$/

const CSS_VALUE = /^(var\(--|#[\da-f]{3,8}$|rgba?\(|repeat\(|minmax\(|calc\(|-?[\d.]+(px|em|rem|fr|%|deg|s|ms)\b|1fr|translate|scale\(|none$|auto$|currentColor$|color-mix)/i
const SVG = /^\s*(M ?(-?[\d.]|\{)|[LCHVQ]\{|[Zz]$|\{\w+\}(Z|\{\w+\}Z)$)/
const URL = /^(https?:|\.{0,2}\/(?![*\s])|\{\w*(BASE|baseUrl|base)\w*\}\/|\{BASE\}|file:|blob:|data:|~\/|C:\/)/

/** Single files whose own habits come before the general rules: values that look like keys and are shown as they are, and the reverse. */
const OWN: Rule[] = [
  // shown as they are stored
  [/^prop:status\b|^compare/, text('agent-result'), /lettering\/encargos\.ts$/],
  [/^prop:use < var:STARTS/, text('agent-result')],
  [/^prop:label < var:STARTS/, text('option')],
  [/^prop:author\b|^default:author|^call:default#0 < prop:author|^var:AUTHOR/, text('other')],
  [/^prop:vendor\b|^prop:license\b/, text('generated-project-data')],
  [/^prop:name\b.*(prop:(axes|instances|masters)|var:(INSTANCES|\w*AXES))|^prop:(name|style) < var:masters/, text('generated-project-data')],
  [/^prop:key < call:push#0/, text('label'), /web\/src\/lib\/proposals\.ts$/],
  [/^var:GROUPS$/, text('label'), /^apps\/web\/src\/(components|modes)\/|web\/src\/lib\/(variations|criadero-fuente)\.ts$/],
  // a group of params is its own name: the copies kept in lists move with it
  [/./, text('label'), null, /^(Proporciones|Color|Forma|Remates|Ritmo)$/],
  [/^var:INTENTS/, text('generated-project-data'), /engine\/src\/project\.ts$/],
  // values without a name are shown raw, and agents read all of them
  [/^prop:options < var:PARAM_SPECS/, text('option')],
  [/^on:\[\] < attr:pickedAs|^prop:rootLabel/, text('label')],
  [/^prop:(contorno|trazo|retoque) < on:\[\]|^prop:\w+ < var:HOW/, text('label'), /^apps\/web/],
  [/^prop:key < var:TOOLS/, text('shortcut'), /^apps\/web/],
  [/^var:KEYS/, text('label'), /AgentPanel\.tsx$/],
  [/^call:createWorker#0/, text('error'), /^apps\/server/],
  [/^call:contoursIn#1/, text('error')],
  // what a message is about: a key that the row compares and never shows
  [/^prop:about\b|^call:settle#0|^call:toast#2|^var:about$/, skip('identifier'), /^apps\/web/, /^(undo|lab|(saves|trash|proposal|copy|reference|breed|sketch|open|leave|export|order|damaged):\S*)$/],
  // the code of a failure, for programs
  [/^new:HttpError#2/, skip('identifier'), /^apps\/server/, /^[a-z-]+$/],
  // why a document cannot be opened, sentence by sentence
  [/^prop:family\b/, text('label'), /server\/src\/app\.ts$/, / \(/],
  [/^prop:why\b|^new:Foreign#1|^returned < (var:(pastOf|leftOf|inItsPlace|foreign|shut|shown)|prop:subject)/, text('error'), /server\/src\/repair\.ts$/],
  [/^call:join#0 < new:HttpError#1/, text('error'), /server\/src\/repair\.ts$/],
  [/^new:Replaced#1/, text('error'), /server\/src\/history\.ts$/],
  [/^prop:keys\b/, text('shortcut'), /CommandPalette\.tsx$/],
  [/^var:(rows|draw)$/, text('shortcut'), /Chrome\.tsx$/],
  [/^var:save$/, text('status'), /Chrome\.tsx$/],
  [/^call:say#0/, text('status'), /web\/src\/lib\/drawing\.ts$/],
  [/^call:say#[23]/, text('check'), /Review\.tsx$/],
  [/^var:(applyBlock|saveBlock|status|short|FREEZES)$|^returned < var:wantHint|^prop:text < prop:notes/, text('hint'), /^apps\/web/],
  [/^returned < var:(glyphProblem|refusal|mastersReason|tooMany|cannotBreed)|^returned < var:why$/, text('error'), /^apps\/web/],
  [/^var:why$|^prop:why\b/, text('error'), /web\/src\/lib\/(limits|persistence|store)\.ts$/],
  [/^var:(UI_BODY|UI_STRONG|CONTROLS|ctx|SAMPLE)$|^returned < var:around/, text('sample-text'), /^apps\/web/],
  [/^var:name$|^call:useState#0/, text('sample-text'), /^apps\/web/, /^nasqa$/],
  [/^var:base$/, text('generated-project-data'), /web\/src\/lib\/lettering\.ts$/],
  [/^call:goOffline#0/, text('log')],
  [/^call:default#0 < prop:(lead|lines|text)\b/, text('generated-project-data'), /liquid\/style\.ts$/],
  // the release: messages, then what the specimen page and the stylesheet say
  [/^var:ALONE/, text('error'), /server\/src\/release\.ts$/],
  [/^prop:code\b/, skip('identifier'), /lettering\/src\/saves\.ts$/, /^[a-z-]+$/],
  // those files hold the sentences of a blocked release, and of a save that cannot be opened, and nothing else: any text of them is an error
  [/./, text('error'), /lettering\/src\/(blocked|saves)\.ts$/],
  [/./, text('export'), /server\/src\/release\.ts$/, /\/\*/],
  [/./, skip('markup'), /server\/src\/release\.ts$/, /^ checked$/],
  [/./, skip('css-value'), /server\/src\/release\.ts$/, /^[\s;]*(@font-face|\}|src:|font-[\w-]+:|body:has)|, sans-serif$| Fallback$|^\{cssStr/],
  [/^prop:(local|defaultFontFamily)\b/, skip('css-value')],
  [/^prop:reference/, text('export'), /server\/src\/release\.ts$/],
  // OpenType: a feature's name is shown by the apps that use the font
  [/./, text('export'), /^packages\/engine/, /featureNames/],
  [/./, skip('opentype-code'), /^packages\/engine/, /^\s*(ignore )?sub |^\s*(lookup|feature) \w+ \{|^\} \w+;|^@\w+ = \[/],
  // tools: every line of an answer
  [/^var:(lines|text|label|notes|head|all|legend)\b|^returned < var:(short|say|list|side)\b|^call:list#0/, text('agent-result'), /server\/src\/(tools|draw|render|lettering\/tools)\.ts$/],
  [/^call:label#0/, text('agent-result'), /^apps\/server/],
  // what the breeding writes in a proposal
  [/^var:(steps|path|moved|spacing)$|^returned < var:(line|titleOf|centredLine)\b/, text('history-message'), /^packages\/(lettering\/src\/breed-|engine\/src\/(breed-font|spacing\/solve))/],
  // checks of the drawings that only the lab's scripts print
  [/./, text('log'), /engine\/src\/(styles\/organic\/(organicity|anchoring)|perception\/raster)\.ts$/, /\p{L}{3,}.*\s/u],
  [/^prop:caution\b|^returned < prop:caution|^var:(why|spells)$/, text('hint'), /lettering\/src\/skins\//],
  [/^call:knob#[12]/, text('hint'), /lettering\/src\/skins\//, /[ =]/],
  [/^call:knob#[01]/, text('label'), /lettering\/src\/skins\//, /^[\p{Lu}]/u],
  // findings of the lab
  [/^prop:(title|detail|fix)\b|^var:(what|discrete)$|^returned < var:say$/, text('check'), /engine\/src\/(checks|drawing-lint)\.ts$/],
  [/^prop:(label|detail|fix)\b/, text('check'), /species\/fitness\.ts$/],
  [/^returned < (var:judge|prop:accept)\b/, text('judge-sentence'), /lettering\/src\/breed-/],
  [/./, skip('markup'), /lettering\/src\/render\.ts$/, /<\/defs>|<fe\w+ /],
  [/^var:name$/, skip('glyph-data'), /(osario|menguante)\/library\.ts$/],
  [/^returned < var:(failure|paramsProblem)$/, text('error'), /web\/src\/components\/Trash\.tsx$|engine\/src\/problems\.ts$/, /^\{\w+\}: \{\w+\}$/],
  // joints of a sentence
  [/^returned < var:and$/, text('judge-sentence'), /engine\/src\/judge\.ts$/, /^[ey]$/],
  [/^(call:replace#1|on:replace|returned).*/, text('judge-sentence'), /engine\/src\/(judge|accepted)\.ts$/, /^(del |(el|la) \{\w+\})$/],

  [/^call:compare#2/, text('check'), /drawing-lint\.ts$/],
  [/^call:m#1 < prop:masters|^prop:\d+:\d+ < var:NAMES|^returned < var:styleName/, text('generated-project-data'), /^packages\/engine/],
  [/^var:WEIGHTS|^call:master#1 < prop:masters/, text('generated-project-data'), /menguante\/library\.ts$/],
  [/^(returned|default:many).*|^var:(half|other|ENDS|KINDS|title|MOD)$|^call:str#0 < prop:(role|title)|^call:String#0 < call:push#0|^prop:(from|to) < call:push#0|^call:push#0 < at/, text('label'), /^apps\/web/, /^(cursiva|redonda|Plano|Redondo|Serifa|Cifra|Papelera|Ctrl|agente|Propuesta|ninguno|nota|ahora|se \{0\}|\{one\}s|\{\w+\} [KM]?B|\{names\} y \{names2\})$/],
  [/^var:SEV_ORDER/, skip('known-key')],
  [/^prop:error < call:(resolve|settle)#0/, skip('identifier'), /^apps\/web/, /^worker$/],
  [/^returned < var:(code|describe|hex)$/, skip('identifier'), null, /^U\+\{/],
  [/^var:word$/, text('sample-text'), /Complete\.tsx$/],

  // ---- keys that look like words
  [/^(call:(cls|outward|r|rnd|sym|to|fromEntries)#\d|var:(key|k|GROWTH)$|prop:type )/, skip('identifier'), /^packages\/engine/, /^\S+ ?$/],
  [/^call:(erode|speck)#\d/, skip('identifier'), /lettering\/src\/render\.ts$/],
  [/^var:(idle|kind|EMPTY)$|^call:face#2|^default:style|^call:get#0/, skip('identifier'), /^apps\//, /^[\w.{} @]+$/],
  [/^assign:failed|^var:ANCHOR_LOCS|^prop:author\b/, skip('identifier')],
  [/^call:replace#1 < var:kind/, skip('identifier')],
  [/^prop:model\b|^var:MODEL\b/, skip('model-id')],
  [/^new:Set#0 < var:(ATTRS|ELEMENTS|UNSEEN)/, skip('dom-selector')],
  [/^var:TYPES\b|< var:TYPES$/, skip('http-header')],
  [/^(var|default):(ends|EVENT_NAMES)\b|^new:BroadcastChannel/, skip('dom-event-name')],
  [/^call:toLocale\w+#\d|^new:ListFormat#0|^prop:(hour|minute|day|month|year|second)\b/, skip('locale-format')],
  [/^var:(cls|className)$/, skip('css-class')],
  [/^prop:(role)\b|^call:chunk#0|^prop:type\b/, skip('protocol-field'), /^apps\/(server|mcp)/],
  [/^call:(useFont|useBareFont|useFontAt|fontAt|makeFont|make|kernTable)#\d|^default:id|^call:(create#1|newProject#0|str#0 < prop:status)|^default:(from|name)$|^var:active$/, skip('identifier'), null, /^[^\s]+$/],
  [/^call:say#[04]/, skip('identifier'), /Review\.tsx$/],
  [/^call:(row#4|field#0|ctl#\d|n#0|num#0|knob#0|count#0|glyph#0|pick#\d|pickTarget#0|applyParams?#1|editOutline#3|resolveLocal#1|localOf#0|digest#0|set#0|has#0)/, skip('identifier'), /^apps\/web/, /^\S+$/],
  [/^var:(GOING|TRASH|dir|CLI)$|^call:dir#0/, skip('url/path'), /^apps\/server/],
  [/^on:split|^var:(EYES|BASIC|ACCENTED|marked|LOWER|PUNCTS?|specs|EXTRA)\b|^new:Set#0 < var:(SHOULDER|WESTERN_EXTRA)|^call:(acc|cp|g)#\d|^prop:ch\b/, skip('glyph-data'), /^packages\//],
]

/** Calls, properties and variables that say what a string is for. The first that fits decides. */
const SINKS: Rule[] = [
  // ---- things of the machine
  [/^call:(getItem|setItem|removeItem)#0|^call:(get|set|drop|all|put)#0/, skip('storage-key'), /^apps\/web\/src\/(lib\/(persistence|store|copies|lettering|proposals|actions|sketch|texts|drawing|judge)|App|components\/(TopBar|Starts)|modes\/)/, /[:/]|^(lang|r|s|t|g|m|p)$/],
  [/^call:(createObjectStore|objectStore|transaction|open)#0/, skip('storage-key'), /^apps\/web/],
  [/^call:withLock#0/, skip('storage-key')],
  [/^call:open#1/, skip('literal-union'), /^apps\/server/, /^\w+$/],
  [/^call:(addEventListener|removeEventListener|on|off|dispatchEvent|emit)#0/, skip('dom-event-name'), /^apps\//],
  [/^call:emit#1|^prop:event\b/, skip('dom-event-name'), null, TOKEN],
  [/^call:(getElementById|querySelector|querySelectorAll|closest|matches|createElement|createElementNS|getAttribute|setAttribute|removeAttribute|hasAttribute|getContext|getPropertyValue|setProperty|getData|setData|execCommand|parseFromString|defineProperty)#\d/, skip('dom-selector')],
  [/^prop:(Content-Type|content-type|Cache-Control|X-[\w-]+|Authorization|Content-Security-Policy|exposeHeaders|allowMethods|allowHeaders)\b|^call:header#0|^prop:(mimeType|method)\b|^var:FILES_CSP/, skip('http-header')],
  [/^prop:type\b/, skip('http-header'), null, /^(application|image|text)\//],
  [/^(call|new):(setting|readDotenv|env)#0|^prop:keyEnv/, skip('env-variable')],
  [/^call:(req|api|image|fetch|fileUrl|cors)#0|^call:fileUrl#1|^new:(URL|EventSource|Worker|Request)#\d|^prop:(baseUrl|url|specimenUrl)\b|^call:(get|post|put|delete|use|patch)#0/, skip('url/path'), /^apps\//, /^[^ ]*\/[^ ]*$|^[\w.]+$/],
  [/^call:open#1/, skip('process-argument'), /^apps\/server/],
  [/^loop\b/, skip('url/path'), /server\/src\/trash\.ts$/],
  [/^var:DRAWN_SPECIES/, skip('identifier'), /species\/index\.ts$/],
  [/^call:(join|resolve|dirname|mkdir|readFile|writeFile|file|rename|exists|move)#\d/, skip('url/path'), /^apps\/(server|mcp)/, /^[^ ]*[\w}]$/],
  [/^call:hash#\d|^call:(childSeed|fork|stream|seedOf|noise)#\d/, skip('seed-name')],
  [/^var:cmd\b/, skip('process-argument'), /^apps\/server/],
  [/^call:request#0/, skip('process-argument'), /^apps\/server/],
  [/./, skip('pdf-syntax'), /^packages\/lettering\/src\/pdf\.ts$/, /^(?!.*(Font Lab|[áéíóúñ])).*$/s],
  [/Fea\b|^var:(ref|cls|to|ownFea|repeat|code|G|locl)\b/, skip('opentype-code'), /^packages\/engine\/src\/styles\/|^packages\/engine\/src\/(kerning|project|own-glyphs|build|glyphs)/, /^(?!.*featureNames).*$/s],
  [/^call:add#[01]/, skip('opentype-code'), /^packages\/engine\/src\/(own-glyphs|build|project)/],

  // ---- console
  [/^call:(log|info|warn|error|debug|\?)#\d|^call:logApi#\d|^call:logged#\d|^py:print/, text('log'), null, /[ \[]/],
  [/^call:(logApi|logged)#\d/, text('log')],

  // ---- toasts and what the designer did
  [/^prop:tone\b/, skip('literal-union'), /^apps\/web/, TOKEN],
  [/^prop:label < prop:action/, text('button'), /^apps\/web/],
  [/call:(toast|undoable|refused|offerCopy)#\d/, text('toast'), /^apps\/web/],
  [/^call:(copyText|tooMany|readOnlyBlocked)#\d/, text('toast'), /^apps\/web/],
  [/^call:move#1/, text('toast'), /^apps\/web/],
  [/^call:(edit|typing|change|endGesture|addPaths|store|stash|run|undo)#0|^call:(adopt|setK|replaceProject|replacePiece|asSnapshot)#1|^call:(setGlyphEdit|put)#2|^prop:lastLabel|^call:putProject#1/, text('history-message'), /^apps\/web/],
  [/^call:(commit|create|proposeDrawn|born)#[1-4]|^default:(title|message)\b|^prop:message\b|^call:default#0 < prop:message/, text('history-message'), /^apps\/server/, /[ A-Z{]/],

  // ---- errors
  [/^throw\b|^(new|call):(Error|HttpError|ApiError|WorkerError|TooComplex|BudgetError|UnsafeSvgError|TimeoutError|RangeError|TypeError|badRequest|notFound|fail|failure|errMessage|failed)#\d/, text('error')],
  [/^prop:(error|saveError)\b|^var:(error|refused|OFFLINE|NO_PROVIDER)\b|^py:(raise|value:error)/, text('error'), null, /[ {]/],
  [/^call:(refine|regex|paramsProblem|checkProject|parseJsonParam|setError)#\d|^default:what\b/, text('error')],

  // ---- tools
  [/^call:describe#0|^prop:description\b/, text('agent-tool-description'), /^apps\/(server|mcp)/],
  [/^call:registerTool#0/, skip('identifier')],
  [/^prop:mission\b|^var:(INSTRUCTIONS|systemPrompt|firstMessage|paramTable|DRAWING_ADVICE)\b/, text('agent-prompt')],
  [/^returned < var:(systemPrompt|firstMessage|paramTable|omitted)\b|^call:runAgent#0/, text('agent-prompt')],

  // ---- specimens
  [/^attr:text\b|^call:(sample|tx)#0|^prop:text < (var:TESTER_PRESETS|prop:tester|call:renderPng)|^var:(COLOUR_SAMPLE|defaultText)\b|^prop:\w+ < var:PARAGRAPHS|^returned < var:(defaultText|allTextFor)|^call:useState#0 < var:\[text/, text('sample-text')],

  // ---- named properties
  [/^prop:(label|name|title)\b.*var:(TESTER_PRESETS|GRADES|TOOLS|LEVELS|META|MODES|PATHS|ROLES|SECTIONS|USES)\b/, text('label')],
  [/^prop:label < prop:(action|past)\b/, text('button')],
  [/^prop:(\w+) < var:(\w*(LABEL|_NAME|TIPS|HOW|MARK|VERDICT|STATUS|INTENT|DISCRETE|TITLES|hints|HINTS))$/, text('label'), null, /[A-ZÁÉÍÓÚ ]|[^\x00-\x7f]|^(remate|serifa|construccion)$/],
  [/^on:\[\]/, text('label'), null, / |^retoque$/],
  [/^prop:hint\b/, text('hint')],
  [/^prop:(note|sub)\b/, text('description')],
  [/^prop:(label|group|caption|legend)\b/, text('label')],
  [/^prop:(title|detail|fix|why|rationale|undressed|noBreed|typeface|caution|breeding)\b/, text('description')],
  [/^attr:(label|parentLabel|caption|count|suffix)$/, text('label')],
  [/^attr:(hint|inactive)$/, text('hint')],
  [/^attr:defaultValue$/, text('placeholder'), null, /@/],
  [/^call:(count|plural|letters)#[12]/, text('label')],
  [/^call:(knob|field)#1|^call:useAnswer#0/, text('label'), /^apps\/web/],
  [/^prop:(purpose|useCases|personality|constraints|references|family|designer|license|description)\b|^call:newProject#1|^default:family/, text('generated-project-data')],
  [/^call:(roman|sans)#[24]/, text('generated-project-data'), /starts\.ts$/],
]

/** Content nobody reads, wherever it goes. */
const CONTENT: Rule[] = [
  [/./, skip('svg-path-data'), null, SVG],
  [/./, skip('css-value'), null, CSS_VALUE],
  [/./, skip('url/path'), null, URL],
  [/./, skip('url/path'), null, /^\S*[\w}\])]\.(ts|tsx|js|json|jsonl|py|ttf|woff2?|css|html|svg|png|pdf|env|cli)$/],
  [/./, skip('process-argument'), null, /^--[\w-]+$/],
  [/./, skip('http-header'), null, /^(application|image|text|font)\/[\w.+*-]+$/],
  [/./, skip('markup'), null, /^\s*[\w:-]+="/],
  [/./, skip('glyph-data'), null, /^@?K[RL][_:]\S* ?\S*$/],
  // several words joined by marks and no space: `art-director`, `run_checks`, `target:all`, `{id}-italica`
  [/./, skip('identifier'), null, /^(?=.*[A-Za-z}][:_|/@#~.=-]|[_~])[\w{}:|/@#~.=+-]*[\w}:/-]$/],
  [/^prop:(kind|id|status|mode|axis|target|master|glyph|tone|change|key|format|style|value|section|source|slot|serif|terminal|batch|preview)\b|^attr:(tone|scope)|^new:(Set|Map)#0|^prop:name\b/, skip('identifier'), null, /^[\w{}|@.:-]+$/],
  [/./, skip('identifier'), null, /^(\{\w+\}[|/:@#~_.>=,;\- ]?)+$/],
]

/** Files whose prose is of one kind when no sink says more. The first that fits decides. */
const PROSE: [RegExp, Kind][] = [
  [/engine\/src\/judge\.ts$/, 'judge-sentence'],
  [/engine\/src\/(checks|drawing-lint)\.ts$|species\/fitness\.ts$/, 'check'],
  [/engine\/src\/params\.ts$/, 'warning'],
  [/lettering\/src\/pdf\.ts$/, 'export'],
  [/lettering\/src\/species\/index\.ts$/, 'description'],
  [/lettering\/src\/skins\//, 'hint'],
  [/server\/src\/index\.ts$/, 'generated-project-data'],
  [/engine\/src\/(problems|italic|drawing|edit-patch|patch)\.ts$|server\/src\/(errors|gate|patch|config)\.ts$|sanitize\.ts$|schema\.ts$/, 'error'],
  [/lettering\/src\/(breed[\w-]*|species\/breeding)\.ts$|engine\/src\/(breed-font|spacing\/solve)\.ts$/, 'history-message'],
  [/engine\/src\/accepted\.ts$/, 'judge-sentence'],
  [/engine\/src\/(complete\/|skin\.ts)/, 'description'],
  [/server\/src\/agent\.ts$/, 'agent-prompt'],
  [/server\/src\/release\.ts$/, 'export'],
  [/server\/src\/(tools|draw|render|lettering\/tools)\.ts$|mcp\/src/, 'agent-result'],
  [/specs\.ts$/, 'agent-tool-description'],
  [/presets\.ts$|starts\.ts$/, 'generated-project-data'],
  [/^apps\/web\/src\/components\/Review|modes\/Release/, 'check'],
  [/^apps\/web\/src\/lib\/(texts)/, 'sample-text'],
  [/^apps\/web\/src\/lib\/(limits)/, 'error'],
  [/^apps\/web\/src\/lib\/(lettering|drawing|judge|persistence)/, 'status'],
  [/^apps\/web\/src/, 'label'],
  [/./, 'other'],
]

const SPANISH = /[áéíóúüñ¿¡«»]|(^|[\s(])(de|la|el|los|las|que|para|con|sin|una?|del|al|se|en|por|no|ya|es|son|tu|tus|su|sus|más|esta|este|desde|hasta|cada|sobre|entre|pero|como)(?=$|[\s.,;:)])/i
/** What stays of a message once its data is taken out. */
export const bare = (l: Pick<Lit, 'text' | 'variables'>) => l.variables.reduce((s, v) => s.split(`{${v.name}}`).join(' '), l.text)
export const spanish = (s: string) => SPANISH.test(s)
/** A sentence or part of one: two words, a letter ASCII lacks, a word with its full stop, or a word among data. */
const prose = (s: string) => /[^\x00-\x7f]/.test(s.replace(/[^\p{L}¿¡«»]/gu, '')) || (s.match(/\p{L}{2,}/gu) ?? []).length > 1 || /^\s*\p{Lu}\p{L}+[.…:!?]$/u.test(s) || (/\s/.test(s) && /\p{L}{3,}|^\s*(el|la|un|una|en|a) |^ (y|o|and|or|de|del) $|^,? ?(y|o) $/u.test(s))

const fits = (rules: Rule[], l: Lit, chain: string) => rules.find(([w, , f, c]) => w.test(chain) && (!f || f.test(l.file)) && (!c || c.test(l.text)))?.[1]

const jsxKind = (l: Lit): Kind => {
  const { tag = '', cls = '', role = '' } = l.el ?? {}
  if (/alert/.test(role)) return 'error'
  if (/status/.test(role)) return 'status'
  if (tag === 'button' || /Button$/.test(tag)) return 'button'
  if (/^h[1-6]$/.test(tag)) return 'heading'
  if (tag === 'option') return 'option'
  if (tag === 'kbd') return 'shortcut'
  if (tag === 'EngineText' || tag === 'textarea') return 'sample-text'
  if (/\bempty\b|vacio/.test(cls)) return 'empty-state'
  if (/\b(error|bad|danger)\b/.test(cls)) return 'error'
  if (/\bwarn/.test(cls)) return 'warning'
  if (/\b(muted|hint|help|note)\b/.test(cls)) return 'hint'
  return ['p', 'li', 'dd', 'figcaption'].includes(tag) ? 'description' : 'label'
}

/** The pipeline speaks through three doors: errors it raises or returns, what it prints, and the names it writes in the font. */
const pyVerdict = (l: Lit): Verdict => {
  if (/^py:raise/.test(l.sinks[0]) || (l.sinks[0] === 'py:value:error' && /\{/.test(l.text))) return text('error')
  if (l.sinks[0] === 'py:print') return text('log')
  if ((/^(Copyright|Version) \{|^Font Lab$/.test(l.text) || (!/^py:(key|get|in|RIBBI)$/.test(l.sinks[0]) && /^(Thin|(Extra|Semi)?(Light|Bold)|Medium|Regular|Black|Italic|Roman|Bold Italic|Weight)$/.test(l.text)))) return text('export')
  return skip('python-data')
}

/** Skips of a template that is only data: a word spliced into one has to be judged by itself. */
const HOLLOW: Skip[] = ['no-letters', 'identifier']

/** A template that is only data and still says something: quotes, or pieces closed with a full stop. */
const MESSAGE = (l: Lit) => l.form === 'template' && /[«»¿¡]|\}.*\}[.!?…]$/.test(l.text) && !LETTER.test(bare(l))

/** Values joined into a phrase, with a space between two of them: `{label} → {value} ({who})`, and not `{contour}:{seg}` or `{n}%`. */
const JOINED = /\}[^{}]* [^{}]*\{/
/** Such a template is a text where a person reads it: an undo step, a toast, a check, an error, a named property. */
const phrase = (l: Lit, chain: string) => {
  const sink = l.form === 'template' && JOINED.test(l.text) ? fits(OWN, l, chain) ?? fits(SINKS, l, chain) : undefined
  return !!sink && 'kind' in sink && sink.kind !== 'log' && audienceOf(l, sink.kind) !== 'agent'
}

/** `null`: no rule knows this literal, and the run fails. `vocab` holds the words the code uses as keys. */
export const classify = (l: Lit, outer: Verdict | null, vocab: Set<string>): Verdict | null => {
  const chain = l.sinks.join(' < '), words = bare(l)
  const fixed = l.html ? undefined : fits(SYNTAX, l, chain)
  if (fixed) return fixed
  if (l.html) return skip('markup')
  if (l.form === 'py') return pyVerdict(l)
  if (l.form === 'jsx' && !/\S/.test(l.text)) return skip('jsx-whitespace')
  const shown = fits(SHOWN, l, chain)
  if (!LETTER.test(words)) {
    // `«{name}» {why}.` is a message, though all its words are data
    const seen = /[^\s{}]/.test(words) && (shown || /^jsx/.test(chain) || (outer && 'kind' in outer) || MESSAGE(l) || phrase(l, chain))
    if (!seen) return skip('no-letters')
  }
  const own = fits(OWN, l, chain)
  // a word spliced into a sentence goes where the sentence goes; one spliced into markup may be on show by itself
  if (outer && ('kind' in outer || (outer.skip !== 'markup' && !HOLLOW.includes(outer.skip)))) return outer
  if (outer && 'skip' in outer && outer.skip === 'markup') return prose(words) ? own ?? fits(CONTENT, l, chain) ?? text('export') : outer
  if (own) return own
  if (shown) return shown
  if (l.form === 'markup') return text(l.file.startsWith('apps/web') ? 'label' : 'export')
  if (l.sinks[0] === 'jsx') return text(jsxKind(l))
  const sink = fits(SINKS, l, chain)
  if (sink) return sink
  if (l.expects === 'keys' && TOKEN.test(l.text)) return skip('literal-union')
  const quiet = fits(CONTENT, l, chain)
  if (quiet && !MESSAGE(l)) return quiet
  if (GEOMETRY.test(l.file) && (GLYPH.test(l.text) || GLYPH_NAME.test(l.text) || /^.{1,2}$/u.test(l.text))) return skip('glyph-data')
  if (prose(words) || MESSAGE(l)) return text(PROSE.find(([f]) => f.test(l.file))![1])
  if (vocab.has(l.text)) return skip('known-key')
  if (outer && /^[a-z\d]+$/.test(l.text)) return outer
  return null
}

/** Spanish that is skipped on purpose; `--check` fails on any other. Each is a key, not a sentence, and its rule says of what. */
const SPANISH_KEPT: Partial<Record<Skip, RegExp>> = {
  'glyph-data': /^[^\s]+$|^.{1,3}( .{1,3})*$/u,
  'comparison-operand': /^.*$/s, // `extract.ts` links each one to the rows it reads, or lists it alone in `logicReaders`
  'string-operation': /^de el $/,
  'type-position': /./, 'object-key': /./, 'markup': /./, 'import-specifier': /./, 'pdf-syntax': /%PDF/,
  'python-docstring': /./,
}
export const hiddenSpanish = (skipped: Skip, s: string) => /\p{L}{4}|\p{L} /u.test(s) && spanish(s) && !SPANISH_KEPT[skipped]?.test(s)

type Audience = 'person' | 'agent' | 'both'
/** Who receives a text: checked by following each path (web component, HTTP answer, tool answer, prompt, MCP). The first that fits decides. */
const AUDIENCE: [file: RegExp, kinds: Kind[] | null, who: Audience][] = [
  [/./, ['log'], 'person'],
  [/./, ['history-message', 'generated-project-data'], 'both'], // `list_history`, `get_project`
  [/^apps\/web/, ['agent-prompt'], 'both'], // the goal is shown in the panel's log
  [/^apps\/web/, null, 'person'],
  [/^apps\/mcp/, null, 'agent'],
  [/./, ['export'], 'person'],
  [/^apps\/server\/src\/lettering\/encargos/, ['agent-result'], 'agent'], // `list_commissions` prints the status; the dashboard only compares it
  [/^apps\/server/, ['error', 'other'], 'both'],
  [/^apps\/server/, null, 'agent'], // the role names go into the system prompt; the dashboard has its own
  [/^pipeline/, null, 'both'],
  [/^packages\/engine/, null, 'both'], // the same finding is on the card and in `run_checks`; labels and hints are in the specs
  [/lettering\/src\/(starts|skins\/|osario\/|menguante\/|sanitize|schema|liquid\/style|breed)/, ['error', 'hint', 'description', 'option', 'agent-result'], 'both'],
  [/lettering\/src\/skins\//, null, 'both'],
  [/lettering\/src\/(compose|layout|knobs|blocked|saves)/, ['error'], 'both'],
  [/^packages\/lettering/, null, 'person'],
]
export const audienceOf = (l: Lit, kind: Kind): Audience => kind === 'history-message' && !persistedOf(l, kind) ? 'person' : AUDIENCE.find(([f, k]) => f.test(l.file) && (!k || k.includes(kind)))![2]

/** Labels of the undo stack that never leave the window; every other one can become the message of a saved revision. */
const WINDOW_ONLY = /^call:(replaceProject|asSnapshot|stash)#/
export const persistedOf = (l: Lit, kind: Kind) => {
  if (kind === 'history-message') return !WINDOW_ONLY.test(l.sinks[0])
  if (kind === 'generated-project-data' || kind === 'export') return true
  if (/engine\/src\/checks\.ts$/.test(l.file) && l.sinks[0] === 'prop:title') return true // «Lo quiero así: {title}» goes to the history
  if (kind === 'option' && /^prop:options < var:PARAM_SPECS/.test(l.sinks.join(' < '))) return true
  return (/encargos\.ts$/.test(l.file) && /^prop:status/.test(l.sinks[0])) || /^(prop|default):author|^call:default#0 < prop:author|^var:AUTHOR/.test(l.sinks.join(' < '))
}

/** Code that decides something from the words of a text. `needle` finds its line, so the table fails loudly when the code moves. */
export type LogicReader = { file: string; needle: string; how: string; reads: (r: { file: string; text: string; kind: string; context: string }) => boolean }
const engineTitle = (r: { file: string; context: string }) => /engine\/src\/checks\.ts$/.test(r.file) && r.context === 'prop:title'
const STYLE = (r: { text: string; kind: string }) => r.kind === 'generated-project-data' && /^(Regular|Italic|Bold|Bold Italic|\{name\} Italic)$/.test(r.text)
export const LOGIC_READERS: LogicReader[] = [
  { file: 'apps/web/src/components/Review.tsx', needle: 'title.endsWith(', how: 'groups the checks by weight: reads the weight’s name in brackets at the end of the title', reads: (r) => engineTitle(r) && /\(\{\w+\}\)$/.test(r.text) },
  { file: 'apps/web/src/components/Review.tsx', needle: 'c.id + c.title', how: 'the title is part of the React key of the row', reads: engineTitle },
  { file: 'apps/web/src/components/Review.tsx', needle: "!== 'All rights reserved'", how: 'compares the licence with the default one', reads: (r) => r.text === 'All rights reserved' },
  { file: 'apps/web/src/components/Review.tsx', needle: "vendor !== 'NONE'", how: 'compares the vendor with the default one', reads: (r) => r.text === 'NONE' && /project\.ts$/.test(r.file) },
  { file: 'packages/engine/src/drawing-lint.ts', needle: "detail.split(' ')[0]", how: 'groups the remarks by the first word of their detail', reads: (r) => /drawing-lint\.ts$/.test(r.file) && /detail/.test(r.context) },
  { file: 'packages/engine/src/project.ts', needle: 'export const styleName =', how: 'tests the name of the style to add «Italic» once', reads: (r) => /engine\/src\/.*(presets|project)\.ts$/.test(r.file) && /^(Regular|Italic|\{name\} Italic)$/.test(r.text) },
  { file: 'apps/server/src/tools.ts', needle: 'BRIEF_BIAS', how: 'regular expressions with Spanish words read the brief to bias the variations', reads: (r) => r.kind === 'generated-project-data' && /prop:(purpose|personality|references|constraints)|call:(sans|roman)/.test(r.context) },
  { file: 'apps/web/src/components/Inspector.tsx', needle: 'GROUPS.map(', how: 'the group’s name is the key that gathers its params', reads: (r) => /^(Proporciones|Color|Forma|Remates|Ritmo)$/.test(r.text) && r.kind === 'label' && (/params\.ts$/.test(r.file) || /GROUPS|SHAPE|new:Set/.test(r.context)) },
  { file: 'apps/web/src/components/Inspector.tsx', needle: 'DISCRETE_LABEL[o] ?? o', how: 'the value is the key the project stores; it is shown as it is when DISCRETE_LABEL has no name for it', reads: (r) => /params\.ts$/.test(r.file) && r.context === 'prop:options' },
  { file: 'packages/engine/src/checks.ts', needle: "useCases.includes('ui')", how: 'a font for interfaces gets two more checks', reads: (r) => r.text === 'ui' && r.context === 'prop:useCases' },
  { file: 'apps/web/src/components/Starts.tsx', needle: 's.use === u.id', how: 'groups the starting points by use', reads: (r) => /starts\.ts$/.test(r.file) && r.context === 'prop:use' },
  { file: 'apps/server/src/app.ts', needle: "start.use === 'titular'", how: 'the use of a starting point becomes the intent of the new project', reads: (r) => /starts\.ts$/.test(r.file) && r.context === 'prop:use' && r.text !== 'texto' },
  { file: 'packages/engine/src/checks.ts', needle: "intent === 'experimental'", how: 'an experimental font skips the checks of coverage and legibility (judge.ts, drawing-lint.ts and the dashboard’s judge.ts compare it too)', reads: (r) => r.context === 'var:INTENTS' && r.text === 'experimental' },
  { file: 'apps/web/src/components/Encargos.tsx', needle: "e.status !== 'dibujado'", how: 'compares the status of a commissioned character', reads: (r) => /lettering\/encargos\.ts$/.test(r.file) && r.kind === 'agent-result' },
  { file: 'apps/web/src/lib/persistence.ts', needle: "author === 'designer'", how: 'tells the designer’s own changes from the others by the author (lettering.ts too)', reads: (r) => r.text === 'designer' && r.kind === 'other' },
  { file: 'apps/web/src/lib/proposals.ts', needle: '.replace(/^agent:/', how: 'takes the prefix off the author to show the role', reads: (r) => /^agent:/.test(r.text) && r.kind === 'other' },
  { file: 'apps/server/src/release.ts', needle: '-(Regular|Italic)', how: 'finds the main font of the family by the style in its file name', reads: (r) => STYLE(r) && /^(Regular|Italic)$/.test(r.text) },
  { file: 'pipeline/fontlab/compile.py', needle: 'RIBBI = {', how: 'the style’s name decides how the family is grouped, and « Italic» at its end which upright it goes with', reads: (r) => STYLE(r) },
  { file: 'packages/engine/src/judge.ts', needle: "replace('de el ', 'del ')", how: 'joins the preposition and the article of the letter’s name', reads: (r) => /engine\/src\/(judge|accepted)\.ts$/.test(r.file) && /^el \{/.test(r.text) },
]

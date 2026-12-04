/**
 * "Pedido por mensaje": convierte un texto pegado de WhatsApp en líneas de pedido.
 *
 *   "Hola, para Botica San Juan:
 *    2 amoxicilina 500
 *    paracetamol jarabe x 3
 *    - dolo rod b 5 cajas"
 *
 * Cada línea se separa en cantidad + descripción y la descripción se compara con el
 * catálogo por palabras (tolera abreviaturas: tab, cap, jbe, susp, amp, fco… y errores
 * de tipeo de una o dos letras). Todo corre en el navegador, sin servicios externos.
 */

export interface CatalogItem {
    id: number
    name: string
    code: string | null
    detail?: string | null
    laboratory: string | null
    available: number
}

export interface NamedItem {
    id: number
    name: string
}

export type Confidence = 'alta' | 'revisar' | 'ninguna'

export interface ParsedLine<P extends CatalogItem> {
    key: number
    raw: string
    quantity: number
    quantityGiven: boolean
    match: P | null
    confidence: Confidence
    alternatives: P[]
}

export interface ParseResult<P extends CatalogItem, C extends NamedItem> {
    lines: ParsedLine<P>[]
    client: C | null
    ignored: string[]
}

const STOP = new Set([
    'de', 'del', 'la', 'el', 'los', 'las', 'por', 'con', 'c', 'y', 'para', 'un', 'una', 'unos', 'porfa', 'favor', 'pf', 'porfavor',
    'quiero', 'necesito', 'necesitamos', 'mandame', 'mandar', 'enviame', 'enviar', 'envia', 'envie', 'manda', 'pedido', 'hola', 'buenos',
    'buenas', 'dias', 'tardes', 'noches', 'gracias', 'me', 'nos', 'le', 'q', 'que', 'lo', 'al', 'en', 'o', 'mas', 'x', 'tambien', 'cliente',
    'srta', 'sr', 'dr', 'dra', 'estimado', 'estimada', 'saludos', 'ok', 'please', 'urgente',
])

/** Palabras de presentación: cuentan poco al comparar */
const UNIT = new Set([
    'tab', 'cap', 'comp', 'amp', 'jbe', 'susp', 'fco', 'sol', 'iny', 'caja', 'g', 'mg', 'ml', 'mcg', 'und', 'rec', 'blister', 'gotas',
    'gel', 'crema', 'tubo', 'pote', 'sobre', 'oral', 'lib', 'prol', 'ret', 'blandas', 'blanda', 'oft', 'cc', 'oz', 'l', 'b', 'd', 'nf',
])

const CANON: [RegExp, string][] = [
    [/^(tab|tabs|tableta|tabletas)$/, 'tab'],
    [/^(cap|caps|capsula|capsulas)$/, 'cap'],
    [/^(comp|comps|comprimido|comprimidos)$/, 'comp'],
    [/^(amp|amps|ampolla|ampollas|ampolleta|ampolletas)$/, 'amp'],
    [/^(jbe|jbes|jarabe|jarabes)$/, 'jbe'],
    [/^(sus|susp|suspension|suspensiones)$/, 'susp'],
    [/^(fco|fcos|frasco|frascos)$/, 'fco'],
    [/^(sol|solucion|soluciones)$/, 'sol'],
    [/^(iny|inyectable|inyectables)$/, 'iny'],
    [/^(cj|cja|cjs|caja|cajas)$/, 'caja'],
    [/^(gr|grs|gramos?)$/, 'g'],
    [/^(und|unds|ud|uds|unid|unids|unidad|unidades|uni|u)$/, 'und'],
    [/^(rec|recub|recubiertos?|recubiertas?)$/, 'rec'],
    [/^(sobres?)$/, 'sobre'],
    [/^(oftal|oftalmica|oftalmico)$/, 'oft'],
]

/** Presentaciones que los clientes suelen nombrar indistintamente */
const FORMS = [['jbe', 'susp', 'sol', 'gotas'], ['tab', 'comp']]

const GENERIC_CLIENT = new Set(['botica', 'boticas', 'farmacia', 'farmacias', 'clinica', 'hospital', 'policlinico', 'centro', 'medico', 'eirl', 'sac', 'srl', 'scrl', 'sa', 'e.i.r.l', 's.a.c', 'sociedad', 'anonima', 'cerrada', 'comercial', 'corporacion', 'empresa', 'inversiones'])

const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function canonical(token: string): string {
    for (const [re, to] of CANON) {
        if (re.test(token)) {
            return to
        }
    }

    return token
}

export function tokenize(text: string): string[] {
    return strip(text)
        .replace(/(\d),(\d)/g, '$1.$2')
        .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // el punto solo cuenta en decimales: "susp.oral" → "susp oral"
        .replace(/(\d)([a-z])/g, '$1 $2')
        .replace(/([a-z])(\d)/g, '$1 $2')
        .split(/[^a-z0-9.%]+/)
        .map((t) => t.replace(/^\.+|\.+$/g, ''))
        .filter(Boolean)
        .map(canonical)
}

const isNumber = (t: string) => /^\d+(\.\d+)?%?$/.test(t)

function weight(token: string): number {
    if (isNumber(token)) {
        return 1.2
    }

    return UNIT.has(token) || token.length === 1 ? 0.3 : 1
}

/** Distancia de edición con corte temprano (solo nos importan 0, 1 o 2) */
function closeEnough(a: string, b: string, max: number): boolean {
    if (Math.abs(a.length - b.length) > max) {
        return false
    }

    let prev = Array.from({ length: b.length + 1 }, (_, i) => i)

    for (let i = 1; i <= a.length; i++) {
        const row = [i]
        let best = i

        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
            best = Math.min(best, row[j])
        }

        if (best > max) {
            return false
        }

        prev = row
    }

    return prev[b.length] <= max
}

/** Qué tan bien una palabra del mensaje aparece entre las palabras del producto (0 a 1) */
function tokenScore(q: string, words: string[]): number {
    let best = 0

    for (const p of words) {
        if (p === q) {
            return 1
        }

        if (isNumber(q) || isNumber(p)) {
            continue // las concentraciones deben coincidir exactas: 500 ≠ 250
        }

        const group = FORMS.find((g) => g.includes(q))

        if (group && group.includes(p)) {
            best = Math.max(best, 0.6) // "jarabe" para una suspensión, "tab" para un comprimido
            continue
        }

        if (q.length >= 3 && p.startsWith(q)) {
            best = Math.max(best, 0.85) // "amoxi" → "amoxicilina"
        } else if (p.length >= 4 && q.startsWith(p)) {
            best = Math.max(best, 0.7)
        } else if (q.length >= 5 && closeEnough(q, p, q.length >= 8 ? 2 : 1)) {
            best = Math.max(best, 0.75) // errores de tipeo
        }
    }

    return best
}

interface Indexed<P> {
    item: P
    words: string[]
    core: string[]
    lab: string[]
    code: string
    barcode: string
}

function index<P extends CatalogItem>(catalog: P[]): Indexed<P>[] {
    return catalog.map((item) => {
        const words = tokenize(item.name).filter((t) => !STOP.has(t))

        return {
            item,
            words,
            core: words.filter((t) => !UNIT.has(t) && t.length > 1).slice(0, 5),
            lab: tokenize(item.laboratory ?? '').filter((t) => !STOP.has(t)),
            code: (item.code ?? '').replace(/^0+/, ''),
            barcode: item.detail ?? '',
        }
    })
}

function scoreProduct<P>(query: string[], raw: string, p: Indexed<P>): number {
    const compact = raw.replace(/\s/g, '')

    if (/^\d{3,13}$/.test(compact) && (compact === p.barcode || compact.replace(/^0+/, '') === p.code)) {
        return 1.2 // código o código de barras exacto
    }

    let sum = 0
    let total = 0
    let words = 0

    for (const q of query) {
        const w = weight(q)
        let m = tokenScore(q, p.words)

        if (m === 0 && !isNumber(q)) {
            m = 0.6 * tokenScore(q, p.lab) // "amoxicilina medifarma"
        }

        if (m > 0 && !isNumber(q) && !UNIT.has(q)) {
            words++
        }

        sum += w * m
        total += w
    }

    if (total === 0 || words === 0) {
        return 0 // al menos una palabra real tiene que coincidir
    }

    const covered = p.core.filter((c) => query.some((q) => tokenScore(q, [c]) > 0)).length
    const coverage = p.core.length ? covered / p.core.length : 0
    const brand = p.core[0] && query.some((q) => tokenScore(q, [p.core[0]]) >= 0.85) ? 0.04 : 0

    return 0.8 * (sum / total) + 0.2 * coverage + brand
}

function rank<P extends CatalogItem>(query: string, catalog: Indexed<P>[]) {
    const tokens = tokenize(query).filter((t) => !STOP.has(t))

    if (tokens.length === 0) {
        return []
    }

    return catalog
        .map((p) => ({ p, score: scoreProduct(tokens, query, p) }))
        .filter((r) => r.score >= 0.3)
        .sort((a, b) => b.score - a.score
            // Si empatan, primero el que tiene stock y luego el nombre más corto
            || Number(b.p.item.available > 0) - Number(a.p.item.available > 0)
            || a.p.item.name.length - b.p.item.name.length)
        .slice(0, 4)
}

const UNIT_WORDS = '(?:x|und\\w*|unid\\w*|uds?|cajas?|cjs?|cja|frascos?|fcos?|blisters?|sobres?|ampollas?|amps?|tabletas?|tabs?)'
const LEADING = new RegExp(`^(\\d{1,4})(?!\\s*(?:mg|ml|mcg|gr?|%|\\.\\d|,\\d)\\b)\\s*${UNIT_WORDS}?\\.?\\s+(?=[a-zñ])`, 'i')
const TRAILING = [
    /(?:[-:=]|\bcant(?:idad)?\.?:?)\s*(\d{1,4})\s*(?:und\w*|unid\w*|uds?|cajas?|cjs?|cja)?\.?\s*$/i,
    /\(\s*(\d{1,4})\s*(?:und\w*|unid\w*|uds?|cajas?|cjs?)?\s*\)\s*$/i,
    new RegExp(`\\b(\\d{1,4})\\s*${UNIT_WORDS}\\.?\\s*$`, 'i'),
    /\bx\s*(\d{1,4})\s*$/i,
]

function clean(line: string): string {
    return line
        .replace(/^[\s\-–—•*·>▪●○◦✔✓☑✅🔹🔸👉]+/u, '')
        .replace(/^\d{1,2}(?:\)|\.\s)\s*/, '') // numeración "1) " o "2. "
        .replace(/[*_~]/g, ' ') // formato de WhatsApp
        .trim()
}

/** Separa cantidad y descripción; devuelve también la lectura "sin cantidad" para comparar */
function readQuantity(line: string): { qty: number; text: string; given: boolean; ambiguous: boolean } {
    const lead = line.match(LEADING)

    if (lead) {
        return { qty: parseInt(lead[1]), text: line.slice(lead[0].length), given: true, ambiguous: false }
    }

    for (const re of TRAILING) {
        const m = line.match(re)

        if (m && m.index !== undefined && m.index > 0) {
            return { qty: parseInt(m[1]), text: line.slice(0, m.index), given: true, ambiguous: true }
        }
    }

    return { qty: 1, text: line, given: false, ambiguous: false }
}

function splitMessage(text: string): string[] {
    return text
        .split(/\r?\n/)
        .flatMap((l) => l.split(/;|(?<!\d)\s*,\s*(?=\d{1,4}\s*(?!mg|ml|g\b|gr|%)[a-zñ])|\s+y\s+(?=\d{1,4}\s+[a-zñ])/i))
        .map(clean)
        .filter((l) => /[a-z0-9]/i.test(l))
}

function scoreClient(lineTokens: string[], client: NamedItem): number {
    const words = tokenize(client.name).filter((t) => !STOP.has(t))

    if (!words.length) {
        return 0
    }

    let sum = 0
    let total = 0
    let specific = 0

    for (const w of words) {
        const weightOf = GENERIC_CLIENT.has(w) ? 0.3 : 1
        const m = lineTokens.includes(w) ? 1 : tokenScore(w, lineTokens) >= 0.75 ? 0.85 : 0
        sum += weightOf * m
        total += weightOf

        if (m > 0 && weightOf === 1) {
            specific++
        }
    }

    return specific ? sum / total : 0
}

let nextKey = 1

export function parseOrderMessage<P extends CatalogItem, C extends NamedItem>(text: string, catalog: P[], clients: C[] = []): ParseResult<P, C> {
    const indexed = index(catalog)
    const lines: ParsedLine<P>[] = []
    const ignored: string[] = []
    let client: C | null = null
    let clientScore = 0

    for (const raw of splitMessage(text)) {
        const read = readQuantity(raw)
        let ranked = rank(read.text, indexed)
        let { qty, given } = read

        // "dolo rod b x 30": ese "x 30" puede ser la presentación y no la cantidad
        if (read.ambiguous) {
            const whole = rank(raw, indexed)

            const pack = new RegExp(`x\\s*0*${qty}\\b`)
            const isPack = whole[0] && whole[0].p.item.id === ranked[0]?.p.item.id && pack.test(strip(whole[0].p.item.name))

            if (whole[0] && (isPack || !ranked[0] || whole[0].score > ranked[0].score + 0.05)) {
                ranked = whole
                qty = 1
                given = false
            }
        }

        const best = ranked[0]
        const second = ranked.find((r) => r.p.item.id !== best?.p.item.id)
        const score = best?.score ?? 0

        // ¿La línea es el nombre del cliente? ("para Botica San Juan")
        if (score < 0.75 && !given && clients.length) {
            const tokens = tokenize(raw)
            const found = clients
                .map((c) => ({ c, s: scoreClient(tokens, c) }))
                .sort((a, b) => b.s - a.s)[0]

            if (found && found.s >= 0.75 && found.s > score && found.s > clientScore) {
                client = found.c
                clientScore = found.s
                continue
            }
        }

        if (score < 0.55 && !given) {
            ignored.push(raw)
            continue
        }

        const confidence: Confidence = score >= 0.85 && (!second || score - second.score >= 0.04 || score >= 1.1)
            ? 'alta'
            : score >= 0.55 ? 'revisar' : 'ninguna'

        lines.push({
            key: nextKey++,
            raw,
            quantity: Math.max(1, qty),
            quantityGiven: given,
            match: confidence === 'ninguna' ? null : best.p.item,
            confidence,
            alternatives: ranked.map((r) => r.p.item).filter((p) => p.id !== best?.p.item.id || confidence === 'ninguna').slice(0, 3),
        })
    }

    return { lines, client, ignored }
}

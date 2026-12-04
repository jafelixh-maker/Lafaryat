/**
 * Código de barras EAN-13 en SVG (se imprime nítido en cualquier impresora).
 * Si el código no es EAN-13 válido, muestra solo el número.
 */
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']

export function isEan13(code: string | null | undefined): code is string {
    if (!code || !/^\d{13}$/.test(code)) {
        return false
    }

    const sum = code.slice(0, 12).split('').reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0)

    return (10 - (sum % 10)) % 10 === Number(code[12])
}

function pattern(code: string): string {
    const first = Number(code[0])
    let bits = '101'

    for (let i = 1; i <= 6; i++) {
        const d = Number(code[i])
        bits += PARITY[first][i - 1] === 'L' ? L[d] : G[d]
    }

    bits += '01010'

    for (let i = 7; i <= 12; i++) {
        bits += R[Number(code[i])]
    }

    return bits + '101'
}

export function Barcode({ value, height = 48, className = '' }: { value: string | null | undefined; height?: number; className?: string }) {
    if (!isEan13(value)) {
        return value ? <span className={`font-mono text-xs tracking-widest ${className}`}>{value}</span> : null
    }

    const bits = pattern(value)
    const module = 2
    const quiet = 11 * module
    const width = bits.length * module + quiet * 2
    const guards = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94])
    const textY = height + 12

    return (
        <svg
            viewBox={`0 0 ${width} ${height + 16}`}
            className={className}
            role="img"
            aria-label={`Código de barras ${value}`}
            preserveAspectRatio="xMidYMid meet"
        >
            <rect width={width} height={height + 16} fill="#fff" />
            {bits.split('').map((bit, i) =>
                bit === '1' ? (
                    <rect key={i} x={quiet + i * module} y={0} width={module} height={guards.has(i) ? height + 6 : height} fill="#000" />
                ) : null,
            )}
            <text x={quiet - 4} y={textY} fontSize="13" textAnchor="end" fontFamily="monospace" fill="#000">{value[0]}</text>
            <text x={quiet + 24 * module} y={textY} fontSize="13" textAnchor="middle" fontFamily="monospace" letterSpacing="3" fill="#000">{value.slice(1, 7)}</text>
            <text x={quiet + 70 * module} y={textY} fontSize="13" textAnchor="middle" fontFamily="monospace" letterSpacing="3" fill="#000">{value.slice(7)}</text>
        </svg>
    )
}

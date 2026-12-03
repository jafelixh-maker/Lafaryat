export function formatLocalDate(
    value: string | null | undefined,
    options: Intl.DateTimeFormatOptions = {},
): string {
    if (!value) {
        return '—'
    }

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (!match) {
        return '—'
    }

    const [, year, month, day] = match
    const date = new Date(Number(year), Number(month) - 1, Number(day))

    if (Number.isNaN(date.getTime())) {
        return '—'
    }

    return new Intl.DateTimeFormat('es-PE', options).format(date)
}

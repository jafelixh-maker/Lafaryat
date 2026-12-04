import { Link } from '@inertiajs/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PaginatedData } from '@/types'

interface PaginationProps {
    data: PaginatedData<unknown>
}

export function Pagination({ data }: PaginationProps) {
    const { current_page, last_page, from, to, total } = data

    if (last_page <= 1) {
        return null
    }

    return (
        <div className="flex items-center justify-between px-2 py-3">
            <p className="text-sm text-gray-600">
                Mostrando <span className="font-medium">{from}</span> a{' '}
                <span className="font-medium">{to}</span> de{' '}
                <span className="font-medium">{total}</span> registros
            </p>

            <div className="flex items-center gap-1">
                {data.links.map((link, i) => {
                    // El primer enlace siempre es "anterior" y el último "siguiente"
                    if (i === 0) {
                        return (
                            <Link key={i} href={link.url ?? '#'} preserveScroll>
                                <Button variant="outline" size="sm" disabled={!link.url} className="h-8 w-8 p-0">
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                            </Link>
                        )
                    }

                    if (i === data.links.length - 1) {
                        return (
                            <Link key={i} href={link.url ?? '#'} preserveScroll>
                                <Button variant="outline" size="sm" disabled={!link.url} className="h-8 w-8 p-0">
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </Link>
                        )
                    }

                    return (
                        <Link key={i} href={link.url ?? '#'} preserveScroll>
                            <Button
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                className="h-8 w-8 p-0"
                                disabled={!link.url}
                            >
                                {link.label}
                            </Button>
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}
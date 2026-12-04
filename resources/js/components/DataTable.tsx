import type { ColumnDef } from '@tanstack/react-table'
import {
    flexRender,
    getCoreRowModel,
    useReactTable,
} from '@tanstack/react-table'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[]
    data: TData[]
    emptyMessage?: string
}

export function DataTable<TData, TValue>({
    columns,
    data,
    emptyMessage = 'No hay registros para mostrar.',
}: DataTableProps<TData, TValue>) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    })

    return (
        <div className="overflow-hidden rounded-lg border border-[#004f7d]/10 bg-white dark:border-[#24384a] dark:bg-transparent">
            <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id} className="border-b border-[#004f7d]/10 bg-[#f1f6fa] hover:bg-[#f1f6fa] dark:border-[#24384a] dark:bg-[#172a3a]">
                            {headerGroup.headers.map((header) => (
                                <TableHead key={header.id} className="h-11 px-4 text-[11px] font-bold uppercase tracking-wide text-[#35546d]">
                                    {header.isPlaceholder
                                        ? null
                                        : flexRender(header.column.columnDef.header, header.getContext())}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id} className="transition-colors odd:bg-white even:bg-[#f7fafc] hover:bg-[#7cc242]/10 dark:odd:bg-transparent dark:even:bg-white/[0.03] dark:border-[#24384a]">
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className="px-4 py-2.5 text-sm whitespace-normal">
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={columns.length} className="h-24 text-center text-gray-500">
                                {emptyMessage}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    )
}

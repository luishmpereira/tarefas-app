import React, { useState, useMemo } from "react";
import type {
  ColumnDef,
  PaginationState,
  SortingState,
  RowSelectionState,
  ExpandedState,
} from "@tanstack/react-table";
import {
  useReactTable,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
interface DataTableProps<TData, TValue = any> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  totalCount?: number | null; // Opcional: Quantidade total de registros para paginação remota
  pagination: PaginationState; // Estado atual da paginação
  onPaginationChange: (updater: any) => void; // Função para atualizar a página
  isLoading?: boolean;
  hasNextPage?: boolean; // Se existe uma próxima página (usado quando totalCount é nulo)
  enableRowSelection?: boolean;
  onRowSelectionChange?: (updater: any) => void;
  rowSelection?: RowSelectionState;
  getRowId?: (originalRow: TData, index: number, parent?: any) => string;
  getRowCanExpand?: (row: any) => boolean;
  renderSubComponent?: (props: { row: any }) => React.ReactNode;
}

export function DataTable<TData, TValue = any>({
  columns,
  data,
  totalCount = null,
  pagination,
  onPaginationChange,
  isLoading = false,
  hasNextPage,
  enableRowSelection = true,
  onRowSelectionChange,
  rowSelection: controlledRowSelection,
  getRowId,
  getRowCanExpand,
  renderSubComponent,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [internalRowSelection, setInternalRowSelection] = useState<RowSelectionState>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});

  const rowSelection = controlledRowSelection !== undefined ? controlledRowSelection : internalRowSelection;
  const setRowSelection = onRowSelectionChange || setInternalRowSelection;

  const finalColumns = useMemo(() => {
    if (!enableRowSelection) return columns;

    const selectColumn: ColumnDef<TData, any> = {
      id: "select",
      header: ({ table }) => (
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            checked={table.getIsAllPageRowsSelected()}
            ref={(input) => {
              if (input) {
                input.indeterminate = table.getIsSomePageRowsSelected();
              }
            }}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onChange={row.getToggleSelectedHandler()}
          />
        </div>
      ),
      enableSorting: false,
    };
    return [selectColumn, ...columns];
  }, [columns, enableRowSelection]);

  const hasTotalCount = typeof totalCount === 'number' && totalCount !== null;
  const pageCount = hasTotalCount ? Math.ceil(totalCount / pagination.pageSize) : -1;
  const isLastHeuristicPage = !hasTotalCount && data.length < pagination.pageSize;

  const table = useReactTable({
    data,
    columns: finalColumns,
    pageCount: hasTotalCount ? pageCount : -1,
    manualPagination: true,
    state: {
      sorting,
      pagination,
      rowSelection,
      expanded,
    },
    enableRowSelection: true,
    getRowId,
    getRowCanExpand,
    onSortingChange: setSorting,
    onPaginationChange,
    onExpandedChange: setExpanded,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <div className="overflow-x-auto">
        <table className="w-full min-w-250 border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();

                  return (
                    <th
                      key={header.id}
                      className="px-4 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider border-b-2 border-gray-100"
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-2 ${canSort ? "cursor-pointer select-none hover:text-gray-900" : ""}`}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}

                          {/* Ícone de Ordenação Dinâmico */}
                          {canSort && (
                            <span className="text-gray-400">
                              {{
                                asc: <ArrowUp size={14} />,
                                desc: <ArrowDown size={14} />,
                              }[header.column.getIsSorted() as string] ?? (
                                  <ArrowUpDown size={14} className="opacity-50" />
                                )}
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <tr
                    className={`hover:bg-gray-50 transition-colors border-b border-gray-100 ${row.getIsSelected() ? "bg-indigo-50" : ""
                      }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-4 py-4 text-sm whitespace-nowrap"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                  {row.getIsExpanded() && renderSubComponent && (
                    <tr>
                      <td colSpan={row.getVisibleCells().length} className="p-0 border-b border-gray-100 bg-gray-50/50">
                        {renderSubComponent({ row })}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="h-24 text-center text-gray-500"
                >
                  Nenhum resultado encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-white sm:px-6 mt-2">
        <div className="flex items-center gap-2">
          <p className="text-sm text-gray-700">
            Página <span className="font-semibold">{table.getState().pagination.pageIndex + 1}</span>
            {/* {hasTotalCount && (
              <>
                {" "}
                de <span className="font-semibold">{table.getPageCount()}</span>
              </>
            )} */}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasTotalCount && (
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="p-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsLeft size={16} />
            </button>
          )}
          <button
            onClick={() => {
              onPaginationChange((prev: PaginationState) => ({
                ...prev,
                pageIndex: Math.max(0, prev.pageIndex - 1),
              }));
            }}
            disabled={!table.getCanPreviousPage()}
            className="p-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => {
              onPaginationChange((prev: PaginationState) => ({
                ...prev,
                pageIndex: prev.pageIndex + 1,
              }));
            }}
            disabled={
              hasNextPage !== undefined
                ? !hasNextPage
                : hasTotalCount
                  ? !table.getCanNextPage()
                  : isLastHeuristicPage
            }
            className="p-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={16} />
          </button>
          {hasTotalCount && (
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="p-2 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}


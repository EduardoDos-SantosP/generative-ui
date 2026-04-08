<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  FlexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useVueTable,
  type ColumnDef,
} from '@tanstack/vue-table'
import type { DataTablePart } from '@generative-ui/shared'

const props = defineProps<{
  data: DataTablePart['data']
}>()

type Row = Record<string, unknown>

const columns = computed<ColumnDef<Row>[]>(() =>
  props.data.columns.map((col) => ({
    accessorKey: col.name,
    header: col.name,
    cell: (info) => {
      const value = info.getValue()
      if (value === null || value === undefined) return ''
      if (typeof value === 'object') return JSON.stringify(value)
      return String(value)
    },
    meta: { type: col.type },
  })),
)

const pageSize = ref(10)

const table = useVueTable({
  get data() {
    return props.data.rows as Row[]
  },
  get columns() {
    return columns.value
  },
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  initialState: {
    pagination: {
      pageIndex: 0,
      pageSize: pageSize.value,
    },
  },
})
</script>

<template>
  <div class="data-table-part">
    <header>
      <span class="label">Resultado</span>
      <span class="meta">
        {{ data.rowCount }} {{ data.rowCount === 1 ? 'linha' : 'linhas' }}
        <template v-if="data.truncatedForLlm">
          <span class="badge" title="Apenas as 20 primeiras linhas foram passadas pro LLM no contexto">
            llm: 20
          </span>
        </template>
      </span>
    </header>

    <div class="scroll">
      <table>
        <thead>
          <tr v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <th v-for="header in headerGroup.headers" :key="header.id">
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.getRowModel().rows" :key="row.id">
            <td v-for="cell in row.getVisibleCells()" :key="cell.id">
              <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer v-if="data.rowCount > pageSize">
      <button type="button" class="page-btn" :disabled="!table.getCanPreviousPage()" @click="table.previousPage()">
        ‹
      </button>
      <span class="page-info">
        página {{ table.getState().pagination.pageIndex + 1 }} de {{ table.getPageCount() }}
      </span>
      <button type="button" class="page-btn" :disabled="!table.getCanNextPage()" @click="table.nextPage()">
        ›
      </button>
    </footer>
  </div>
</template>

<style scoped>
.data-table-part {
  background: var(--bg-card);
  overflow: hidden;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.85rem;
  background: var(--bg-elev);
  border-bottom: 1px solid var(--border);
}

.label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  font-weight: 600;
}

.meta {
  font-size: 0.72rem;
  color: var(--text-muted);
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.badge {
  background: var(--warning-bg);
  color: var(--warning);
  border: 1px solid #fde68a;
  padding: 0.05rem 0.4rem;
  border-radius: 3px;
  font-size: 0.62rem;
  font-weight: 600;
}

.scroll {
  overflow-x: auto;
  max-height: 420px;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

th, td {
  text-align: left;
  padding: 0.45rem 0.85rem;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
  color: var(--text);
}

th {
  font-weight: 600;
  background: var(--bg-card);
  position: sticky;
  top: 0;
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-strong);
}

tbody tr:hover {
  background: var(--bg-canvas);
}

tbody tr:last-child td {
  border-bottom: none;
}

footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 0.5rem;
  border-top: 1px solid var(--border);
  background: var(--bg-elev);
}

.page-btn {
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text);
  width: 1.7rem;
  height: 1.7rem;
  border-radius: 3px;
  font-size: 0.85rem;
  transition: background-color 0.15s;
}

.page-btn:hover:not(:disabled) {
  background: var(--bg-hover);
}

.page-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  font-size: 0.72rem;
  color: var(--text-muted);
}
</style>

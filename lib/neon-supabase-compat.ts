import { neonQuery } from '@/lib/db'

type Row = Record<string, any>
type Filter = { column: string; value: unknown; operator?: 'eq' | 'gte' | 'lte' | 'gt' | 'lt' | 'neq' | 'is' | 'is_not' | 'in' | 'ilike' }

function columnsFor(selection: string) {
  const normalized = selection.replace(/\s+/g, ' ').trim()
  if (normalized === '*' || normalized === '') return '*'
  return normalized.split(',').map((part) => part.trim()).filter(Boolean).map((part) => {
    const relation = part.match(/^([a-z_][a-z0-9_]*)\((.*)\)$/i)
    if (relation) return `NULL AS "${relation[1]}"`
    return part
  }).join(', ')
}

class QueryBuilder implements PromiseLike<{ data: any; error: any }> {
  private operation: 'select' | 'insert' | 'update' | 'delete' = 'select'
  private values: Row | Row[] | null = null
  private filters: Filter[] = []
  private selected = '*'
  private sort: { column: string; ascending: boolean } | null = null
  private count = 0
  private one = false
  private maybe = false
  private conflict: string[] = []

  constructor(private readonly table: string) {}
  select(selection = '*') { this.selected = selection; return this }
  insert(values: Row | Row[]) { this.operation = 'insert'; this.values = values; return this }
  update(values: Row) { this.operation = 'update'; this.values = values; return this }
  delete() { this.operation = 'delete'; return this }
  upsert(values: Row | Row[], options?: { onConflict?: string }) { this.operation = 'insert'; this.values = values; this.conflict = (options?.onConflict ?? '').split(',').map((v) => v.trim()).filter(Boolean); return this }
  eq(column: string, value: unknown) { this.filters.push({ column, value, operator: 'eq' }); return this }
  gte(column: string, value: unknown) { this.filters.push({ column, value, operator: 'gte' }); return this }
  lte(column: string, value: unknown) { this.filters.push({ column, value, operator: 'lte' }); return this }
  gt(column: string, value: unknown) { this.filters.push({ column, value, operator: 'gt' }); return this }
  lt(column: string, value: unknown) { this.filters.push({ column, value, operator: 'lt' }); return this }
  neq(column: string, value: unknown) { this.filters.push({ column, value, operator: 'neq' }); return this }
  not(column: string, operator: string, value: unknown) {
    this.filters.push({ column, value, operator: operator === 'is' ? 'is_not' : 'neq' });
    return this
  }
  in(column: string, values: unknown[]) { this.filters.push({ column, value: values, operator: 'in' }); return this }
  ilike(column: string, value: unknown) { this.filters.push({ column, value, operator: 'ilike' }); return this }
  order(column: string, options?: { ascending?: boolean }) { this.sort = { column, ascending: options?.ascending !== false }; return this }
  limit(value: number) { this.count = value; return this }
  single() { this.one = true; return this }
  maybeSingle() { this.maybe = true; return this }
  then<TResult1 = { data: any; error: any }, TResult2 = never>(onfulfilled?: ((value: { data: any; error: any }) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null) { return this.run().then(onfulfilled, onrejected) }

  private async run() {
    try {
      const params: unknown[] = []
      const buildWhere = () => this.filters.length ? ` WHERE ${this.filters.map((f) => {
        if (f.operator === 'in') {
          const values = Array.isArray(f.value) ? f.value : []
          if (!values.length) return 'FALSE'
          const placeholders = values.map((value) => { params.push(value); return `$${params.length}` })
          return `"${f.column}" IN (${placeholders.join(', ')})`
        }
        if (f.operator === 'is' || f.operator === 'is_not') return `"${f.column}" IS ${f.operator === 'is_not' ? 'NOT ' : ''}NULL`
        params.push(f.value)
        const operator = {
          eq: '=',
          neq: '<>',
          gte: '>=',
          lte: '<=',
          gt: '>',
          lt: '<',
          ilike: 'ILIKE',
        }[f.operator ?? 'eq'] ?? '='
        return `"${f.column}" ${operator} $${params.length}`
      }).join(' AND ')}` : ''
      let result
      if (this.operation === 'select') {
        let sql = `SELECT ${columnsFor(this.selected)} FROM "${this.table}"${buildWhere()}`
        if (this.sort) sql += ` ORDER BY "${this.sort.column}" ${this.sort.ascending ? 'ASC' : 'DESC'}`
        if (this.count) sql += ` LIMIT ${this.count}`
        result = await neonQuery(sql, params)
      } else if (this.operation === 'delete') {
        result = await neonQuery(`DELETE FROM "${this.table}"${buildWhere()}`, params)
      } else {
        const rows = Array.isArray(this.values) ? this.values : [this.values]
        if (!rows.length || !rows[0]) return { data: null, error: null }
        const keys = Object.keys(rows[0] as Row)
        let verb: string
        if (this.operation === 'update') {
          const assignments = keys.map((key) => {
            params.push((this.values as Row)[key])
            return `"${key}" = $${params.length}`
          }).join(', ')
          verb = `UPDATE "${this.table}" SET ${assignments}${buildWhere()}`
        } else {
          const quoted = keys.map((key) => `"${key}"`).join(', ')
          const chunks: string[] = []
          for (const row of rows) {
            const placeholders = keys.map((key) => {
              params.push((row as Row)[key])
              return `$${params.length}`
            })
            chunks.push(`(${placeholders.join(', ')})`)
          }
          verb = `INSERT INTO "${this.table}" (${quoted}) VALUES ${chunks.join(', ')}${this.conflict.length ? ` ON CONFLICT (${this.conflict.map((c) => `"${c}"`).join(', ')}) DO UPDATE SET ${keys.map((key) => `"${key}" = EXCLUDED."${key}"`).join(', ')}` : ''}`
        }
        result = await neonQuery(verb + ' RETURNING *', params)
      }
      const data = this.one || this.maybe ? (result.rows[0] ?? null) : result.rows
      if (this.one && !data) return { data: null, error: new Error('Expected one row') }
      return { data, error: null }
    } catch (error) { return { data: null, error } }
  }
}

export function createServerClient() { return { from: (table: string) => new QueryBuilder(table) } }
export const createClient = createServerClient
export async function getSupabaseClient() { return createServerClient() }
export function createBrowserClient() { return createServerClient() }
export function createRouteHandlerClient() { return createServerClient() }
export type SupabaseCompatClient = ReturnType<typeof createServerClient>

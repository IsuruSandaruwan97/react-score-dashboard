import { pool } from './pool'

/**
 * Small query builder over `pg`. It covers the chained query style used across
 * the app (`db.from('x').select(...).eq(...)`) and resolves to
 * `{ data, error, count }` instead of throwing.
 *
 * SERVER ONLY, with full database access: callers must do their own auth checks.
 * All values are sent as bound parameters; identifiers are validated and quoted.
 */

// Rows are dynamic, because the selected columns are only known at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any
type Value = unknown
type Values = Record<string, Value>

export interface DbError { message: string }
export interface DbResult<T> { data: T | null; error: DbError | null; count: number | null }

type Relation = { kind: 'many' | 'one'; key: string }

// Foreign keys that can be embedded in a select, by parent table.
// many: child.key = parent.id    one: parent.key = child.id
const RELATIONS: Record<string, Record<string, Relation>> = {
  events: {
    rounds: { kind: 'many', key: 'event_id' },
    players: { kind: 'many', key: 'event_id' },
    event_judges: { kind: 'many', key: 'event_id' },
    player_field_definitions: { kind: 'many', key: 'event_id' },
    user: { kind: 'one', key: 'created_by' },
  },
  rounds: { scoring_criteria: { kind: 'many', key: 'round_id' } },
  players: { scores: { kind: 'many', key: 'player_id' } },
  scoring_criteria: { rounds: { kind: 'one', key: 'round_id' } },
}

function ident(name: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Invalid identifier: ${name}`)
  return `"${name}"`
}

function relation(parent: string, child: string): Relation {
  const rel = RELATIONS[parent]?.[child]
  if (!rel) throw new Error(`No relation from ${parent} to ${child}`)
  return rel
}

/** Split on commas that are not inside parentheses. */
function splitTopLevel(input: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const ch of input) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      parts.push(current)
      current = ''
    } else current += ch
  }
  parts.push(current)
  return parts.map(p => p.trim()).filter(Boolean)
}

/** Compile "id, alias:child!hint(col, ...)" into a SQL select list. */
function compileColumns(table: string, columns: string): string {
  const parent = ident(table)
  return splitTopLevel(columns).map(part => {
    if (part === '*') return `${parent}.*`
    const embed = part.match(/^(?:(\w+):)?(\w+)(?:!\w+)?\(([\s\S]*)\)$/)
    if (!embed) return `${parent}.${ident(part)}`

    const [, alias, child, inner] = embed
    const rel = relation(table, child)
    const as = ident(alias ?? child)
    const from = ident(child)
    const join = rel.kind === 'many'
      ? `${from}.${ident(rel.key)} = ${parent}."id"`
      : `${from}."id" = ${parent}.${ident(rel.key)}`

    if (inner.trim() === 'count') {
      return `(select json_build_array(json_build_object('count', count(*))) from ${from} where ${join}) as ${as}`
    }
    const sub = `select ${compileColumns(child, inner)} from ${from} where ${join}`
    return rel.kind === 'many'
      ? `(select coalesce(json_agg(row_to_json(e)), '[]'::json) from (${sub}) e) as ${as}`
      : `(select row_to_json(e) from (${sub}) e) as ${as}`
  }).join(', ')
}

function toParam(value: Value): Value {
  // jsonb columns: pg would otherwise turn a JS array into a Postgres array literal.
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) return JSON.stringify(value)
  return value
}

type Filter = (bind: (value: Value) => string) => string

class Query implements PromiseLike<DbResult<Row[]>> {
  private action: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select'
  private columns: string | null = null
  private values: Values[] = []
  private conflict: string[] = ['id']
  private filters: Filter[] = []
  private orders: string[] = []
  private limitCount: number | null = null
  private offsetCount = 0
  private wantCount = false
  private headOnly = false

  constructor(private readonly table: string) {}

  select(columns = '*', options: { count?: 'exact'; head?: boolean } = {}): this {
    this.columns = columns
    this.wantCount = options.count === 'exact'
    this.headOnly = options.head ?? false
    return this
  }

  insert(values: Values | Values[]): this {
    this.action = 'insert'
    this.values = Array.isArray(values) ? values : [values]
    return this
  }

  upsert(values: Values | Values[], options: { onConflict?: string } = {}): this {
    this.insert(values)
    this.action = 'upsert'
    if (options.onConflict) this.conflict = options.onConflict.split(',').map(c => c.trim())
    return this
  }

  update(values: Values): this {
    this.action = 'update'
    this.values = [values]
    return this
  }

  delete(): this {
    this.action = 'delete'
    return this
  }

  private compare(column: string, op: string, value: Value): this {
    this.filters.push(bind => {
      const [relName, relColumn] = column.split('.')
      if (!relColumn) return `${ident(this.table)}.${ident(column)} ${op} ${bind(value)}`
      const rel = relation(this.table, relName)
      if (rel.kind !== 'one') throw new Error(`Cannot filter on ${column}`)
      const child = ident(relName)
      return `exists (select 1 from ${child} where ${child}."id" = ${ident(this.table)}.${ident(rel.key)} and ${child}.${ident(relColumn)} ${op} ${bind(value)})`
    })
    return this
  }

  eq(column: string, value: Value): this { return this.compare(column, '=', value) }
  neq(column: string, value: Value): this { return this.compare(column, '<>', value) }
  gt(column: string, value: Value): this { return this.compare(column, '>', value) }
  gte(column: string, value: Value): this { return this.compare(column, '>=', value) }
  lte(column: string, value: Value): this { return this.compare(column, '<=', value) }
  ilike(column: string, pattern: string): this { return this.compare(column, 'ilike', pattern) }

  in(column: string, values: readonly Value[]): this {
    this.filters.push(bind => `${ident(this.table)}.${ident(column)} = any(${bind([...values])})`)
    return this
  }

  is(column: string, _value: null): this {
    this.filters.push(() => `${ident(this.table)}.${ident(column)} is null`)
    return this
  }

  not(column: string, _operator: 'is', _value: null): this {
    this.filters.push(() => `${ident(this.table)}.${ident(column)} is not null`)
    return this
  }

  /** Case-insensitive "contains" match on any of the columns. */
  search(columns: string[], term: string): this {
    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`
    this.filters.push(bind => {
      const p = bind(pattern)
      return `(${columns.map(c => `${ident(this.table)}.${ident(c)} ilike ${p}`).join(' or ')})`
    })
    return this
  }

  order(column: string, options: { ascending?: boolean } = {}): this {
    this.orders.push(`${ident(this.table)}.${ident(column)} ${options.ascending === false ? 'desc nulls last' : 'asc'}`)
    return this
  }

  limit(count: number): this {
    this.limitCount = count
    return this
  }

  range(from: number, to: number): this {
    this.offsetCount = from
    this.limitCount = to - from + 1
    return this
  }

  /** Resolve to exactly one row; anything else is reported as an error. */
  async single(): Promise<DbResult<Row>> {
    const { data, error, count } = await this.run()
    if (error) return { data: null, error, count }
    if (data?.length !== 1) {
      return { data: null, error: { message: `Expected one row, got ${data?.length ?? 0}` }, count }
    }
    return { data: data[0], error: null, count }
  }

  then<A = DbResult<Row[]>, B = never>(
    onFulfilled?: ((value: DbResult<Row[]>) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null
  ): PromiseLike<A | B> {
    return this.run().then(onFulfilled, onRejected)
  }

  private async run(): Promise<DbResult<Row[]>> {
    try {
      return this.action === 'select' ? await this.runSelect() : await this.runWrite()
    } catch (err) {
      return { data: null, error: { message: err instanceof Error ? err.message : 'Database error' }, count: null }
    }
  }

  private where(params: Value[]): string {
    if (this.filters.length === 0) return ''
    const bind = (value: Value) => `$${params.push(value)}`
    return ` where ${this.filters.map(f => f(bind)).join(' and ')}`
  }

  private async runSelect(): Promise<DbResult<Row[]>> {
    const table = ident(this.table)
    let count: number | null = null
    if (this.wantCount) {
      const params: Value[] = []
      const res = await pool.query(`select count(*)::int as n from ${table}${this.where(params)}`, params)
      count = res.rows[0].n
    }
    if (this.headOnly) return { data: null, error: null, count }

    const params: Value[] = []
    let sql = `select ${compileColumns(this.table, this.columns ?? '*')} from ${table}${this.where(params)}`
    if (this.orders.length) sql += ` order by ${this.orders.join(', ')}`
    if (this.limitCount !== null) sql += ` limit ${Number(this.limitCount)}`
    if (this.offsetCount) sql += ` offset ${Number(this.offsetCount)}`
    // row_to_json keeps timestamps as ISO strings, so rows can go straight to client components.
    const res = await pool.query(`select row_to_json(r) as row from (${sql}) r`, params)
    return { data: res.rows.map(r => r.row), error: null, count }
  }

  private async runWrite(): Promise<DbResult<Row[]>> {
    const table = ident(this.table)
    const params: Value[] = []
    const bind = (value: Value) => `$${params.push(toParam(value))}`
    let sql: string

    if (this.action === 'insert' || this.action === 'upsert') {
      const keys = [...new Set(this.values.flatMap(v => Object.keys(v).filter(k => v[k] !== undefined)))]
      if (keys.length === 0) return { data: [], error: null, count: null }
      const rows = this.values.map(v => `(${keys.map(k => (v[k] === undefined ? 'default' : bind(v[k]))).join(', ')})`)
      sql = `insert into ${table} (${keys.map(ident).join(', ')}) values ${rows.join(', ')}`
      if (this.action === 'upsert') {
        const sets = keys.filter(k => !this.conflict.includes(k)).map(k => `${ident(k)} = excluded.${ident(k)}`)
        sql += ` on conflict (${this.conflict.map(ident).join(', ')}) ${sets.length ? `do update set ${sets.join(', ')}` : 'do nothing'}`
      }
    } else {
      if (this.filters.length === 0) throw new Error(`Refusing to ${this.action} ${this.table} without a filter`)
      if (this.action === 'update') {
        const keys = Object.keys(this.values[0]).filter(k => this.values[0][k] !== undefined)
        if (keys.length === 0) return { data: [], error: null, count: null }
        sql = `update ${table} set ${keys.map(k => `${ident(k)} = ${bind(this.values[0][k])}`).join(', ')}`
      } else {
        sql = `delete from ${table}`
      }
      sql += this.where(params)
    }

    if (this.columns === null) {
      await pool.query(sql, params)
      return { data: null, error: null, count: null }
    }
    const res = await pool.query(
      `with r as (${sql} returning *) select row_to_json(o) as row from (select ${this.columns === '*' ? '*' : splitTopLevel(this.columns).map(ident).join(', ')} from r) o`,
      params
    )
    return { data: res.rows.map(r => r.row), error: null, count: null }
  }
}

export interface Db {
  from(table: string): Query
  rpc(fn: string, args: Values): Promise<DbResult<Row[]>>
}

const db: Db = {
  from: table => new Query(table),
  async rpc(fn, args) {
    try {
      const keys = Object.keys(args)
      const res = await pool.query(
        `select row_to_json(r) as row from ${ident(fn)}(${keys.map((k, i) => `${ident(k)} => $${i + 1}`).join(', ')}) r`,
        keys.map(k => args[k])
      )
      return { data: res.rows.map(r => r.row), error: null, count: null }
    } catch (err) {
      return { data: null, error: { message: err instanceof Error ? err.message : 'Database error' }, count: null }
    }
  },
}

export function getDb(): Db {
  return db
}

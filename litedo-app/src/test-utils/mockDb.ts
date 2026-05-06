/**
 * In-memory mock of the Drizzle database for testing Zustand stores.
 * Mimics the chainable Drizzle query API (select/insert/update/delete with where/orderBy).
 *
 * Usage in tests:
 *   jest.mock('@/shared/database', () => require('@/test-utils/mockDb'));
 *   const { resetMockDb } = require('@/test-utils/mockDb');
 *   beforeEach(() => resetMockDb());
 */

type Row = Record<string, unknown>;

// ---------------------------------------------------------------------------
// In-memory table storage
// ---------------------------------------------------------------------------

const tables: Record<string, Row[]> = {
  categories: [],
  tasks: [],
  sub_tasks: [],
  alarms: [],
  settings: [],
};

/** Reset all tables to empty state. Call in beforeEach. */
export function resetMockDb(): void {
  for (const key of Object.keys(tables)) {
    tables[key] = [];
  }
}

/** Seed a table with initial data. */
export function seedTable(tableName: string, rows: Row[]): void {
  tables[tableName] = rows.map((r) => ({ ...r }));
}

/** Get raw rows from a table (for test assertions). */
export function getTableRows(tableName: string): Row[] {
  return tables[tableName];
}

// ---------------------------------------------------------------------------
// Column references (mimics drizzle column objects)
// ---------------------------------------------------------------------------

function makeCol(name: string) {
  const c = { _col: name } as Record<string, unknown>;
  c.toString = () => name;
  return c;
}

// ---------------------------------------------------------------------------
// Condition evaluators
// ---------------------------------------------------------------------------

function colName(col: unknown): string {
  if (col && typeof col === 'object' && '_col' in (col as Record<string, unknown>)) {
    return colName((col as Record<string, unknown>)['_col']);
  }
  return String(col);
}

function evaluateCondition(cond: unknown, row: Row): boolean {
  if (!cond || typeof cond !== 'object') return true;
  const c = cond as Record<string, unknown>;

  switch (c._op) {
    case 'eq':
      return row[colName(c._col)] === c._val;
    case 'isNull':
      return row[colName(c._col)] === null || row[colName(c._col)] === undefined;
    case 'isNotNull':
      return row[colName(c._col)] !== null && row[colName(c._col)] !== undefined;
    case 'lt':
      return row[colName(c._col)] !== null && String(row[colName(c._col)]) < String(c._val);
    case 'like': {
      const val = String(row[colName(c._col)] ?? '');
      const pattern = String(c._val ?? '');
      const regex = new RegExp(
        '^' + pattern.replace(/%/g, '.*').replace(/_/g, '.') + '$',
        'i',
      );
      return regex.test(val);
    }
    case 'or':
      return (c._conditions as unknown[]).some((sub) => evaluateCondition(sub, row));
    case 'and':
      return (c._conditions as unknown[]).every((sub) => evaluateCondition(sub, row));
    default:
      return true;
  }
}

function buildFilter(conditions: unknown[]): (row: Row) => boolean {
  if (conditions.length === 0) return () => true;
  return (row: Row) => conditions.every((c) => evaluateCondition(c, row));
}

// ---------------------------------------------------------------------------
// Drizzle-style operator functions
// ---------------------------------------------------------------------------

export function eq(column: unknown, value: unknown) {
  return { _op: 'eq', _col: column, _val: value };
}

export function isNull(column: unknown) {
  return { _op: 'isNull', _col: column };
}

export function isNotNull(column: unknown) {
  return { _op: 'isNotNull', _col: column };
}

export function lt(column: unknown, value: unknown) {
  return { _op: 'lt', _col: column, _val: value };
}

export function like(column: unknown, pattern: unknown) {
  return { _op: 'like', _col: column, _val: pattern };
}

export function or(...conditions: unknown[]) {
  return { _op: 'or', _conditions: conditions };
}

export function and(...conditions: unknown[]) {
  return { _op: 'and', _conditions: conditions };
}

export function asc(column: unknown) {
  return { _op: 'asc', _col: column };
}

// ---------------------------------------------------------------------------
// Table definitions (with column references)
// ---------------------------------------------------------------------------

function createTable(name: string, columns: string[]) {
  const table: Record<string, unknown> = {
    _tableName: name,
  };
  for (const c of columns) {
    table[c] = makeCol(c);
  }
  return table;
}

export const categories = createTable('categories', [
  'id', 'name', 'color', 'icon', 'sortOrder', 'createdAt',
]);

export const tasks = createTable('tasks', [
  'id', 'title', 'note', 'categoryId', 'dueDate', 'priority',
  'isCompleted', 'completedAt', 'repeatRule', 'tags', 'deletedAt',
  'createdAt', 'updatedAt',
]);

export const subTasks = createTable('sub_tasks', [
  'id', 'taskId', 'title', 'isCompleted', 'sortOrder',
]);

export const alarms = createTable('alarms', [
  'id', 'taskId', 'triggerAt', 'label',
]);

export const settings = createTable('settings', [
  'key', 'value',
]);

// ---------------------------------------------------------------------------
// Query builder
// ---------------------------------------------------------------------------

class QueryBuilder {
  private _tableName: string;
  private _conditions: unknown[] = [];
  private _orderByCol: unknown = null;
  private _insertValues: Row | null = null;
  private _isUpdate = false;
  private _updateValues: Row | null = null;
  private _isDelete = false;
  private _upsertTarget: unknown = null;
  private _upsertSet: Row | null = null;

  constructor(tableName: string) {
    this._tableName = tableName;
  }

  where(...conditions: unknown[]) {
    this._conditions = conditions;
    return this;
  }

  orderBy(...args: unknown[]) {
    if (args.length > 0) this._orderByCol = args[0];
    return this;
  }

  set(values: Record<string, unknown>) {
    this._updateValues = values;
    this._isUpdate = true;
    return this;
  }

  onConflictDoUpdate(opts: { target: unknown; set: Record<string, unknown> }) {
    this._upsertTarget = opts.target;
    this._upsertSet = opts.set;
    return this;
  }

  /** Make the builder thenable so `await db.select()...` works. */
  then(resolve: (value: unknown) => void, reject?: (reason: unknown) => void) {
    try {
      resolve(this._execute());
    } catch (e) {
      if (reject) reject(e); else resolve(undefined);
    }
  }

  private _execute(): unknown {
    const table = tables[this._tableName];
    if (!table) return [];

    // INSERT
    if (this._insertValues) {
      if (this._upsertTarget && this._upsertSet) {
        const tCol = colName(this._upsertTarget);
        const existingIdx = table.findIndex(
          (r) => r[tCol] === this._insertValues![tCol],
        );
        if (existingIdx >= 0) {
          Object.assign(table[existingIdx], this._upsertSet);
        } else {
          table.push({ ...this._insertValues });
        }
      } else {
        table.push({ ...this._insertValues });
      }
      return [];
    }

    // UPDATE
    if (this._isUpdate && this._updateValues) {
      const filter = buildFilter(this._conditions);
      for (const row of table) {
        if (filter(row)) Object.assign(row, this._updateValues);
      }
      return [];
    }

    // DELETE
    if (this._isDelete) {
      const filter = buildFilter(this._conditions);
      for (let i = table.length - 1; i >= 0; i--) {
        if (filter(table[i])) table.splice(i, 1);
      }
      return [];
    }

    // SELECT
    const filter = buildFilter(this._conditions);
    let results = table.filter(filter);

    if (this._orderByCol) {
      const oCol = colName(this._orderByCol);
      // Default to ascending unless explicitly marked as 'desc'
      const isDesc = (this._orderByCol as Record<string, unknown>)._op === 'desc';
      results = [...results].sort((a, b) => {
        const va = a[oCol] ?? '';
        const vb = b[oCol] ?? '';
        const cmp = String(va).localeCompare(String(vb));
        return isDesc ? -cmp : cmp;
      });
    }

    return results;
  }
}

// ---------------------------------------------------------------------------
// The db object — mimics drizzle(expoDb)
// ---------------------------------------------------------------------------

export const db = {
  select: () => {
    // We need .select().from(table) → returns QueryBuilder
    let _tableName = '';
    const proxy: Record<string, unknown> = {};
    proxy.from = (table: Record<string, unknown>) => {
      _tableName = table._tableName as string;
      return new QueryBuilder(_tableName);
    };
    // Also allow chaining .where directly after .select() (in case it's used)
    proxy.where = (...conditions: unknown[]) => {
      const qb = new QueryBuilder(_tableName);
      return qb.where(...conditions);
    };
    return proxy;
  },

  insert: (table: Record<string, unknown>) => ({
    values: (vals: Record<string, unknown>) => {
      const qb = new QueryBuilder(table._tableName as string);
      (qb as unknown as Record<string, unknown>)['_insertValues'] = vals;
      return qb;
    },
  }),

  update: (table: Record<string, unknown>) => ({
    set: (vals: Record<string, unknown>) => {
      const qb = new QueryBuilder(table._tableName as string);
      (qb as unknown as Record<string, unknown>)['_isUpdate'] = true;
      (qb as unknown as Record<string, unknown>)['_updateValues'] = vals;
      return {
        where: (...conditions: unknown[]) => {
          qb.where(...conditions);
          return qb;
        },
      };
    },
  }),

  delete: (table: Record<string, unknown>) => ({
    where: (...conditions: unknown[]) => {
      const qb = new QueryBuilder(table._tableName as string);
      (qb as unknown as Record<string, unknown>)['_isDelete'] = true;
      qb.where(...conditions);
      return qb;
    },
  }),
};

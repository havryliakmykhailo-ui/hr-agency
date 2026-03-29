import { Factory } from '../../types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Після повторного fetch з БД не губимо локальні «чернетки» з id не-UUID (legacy fallback). */
export function mergeFactories(prev: Factory[], fetched: Factory[]): Factory[] {
  const fetchedIds = new Set(fetched.map(f => f.id));
  const localOnly = prev.filter(f => !UUID_RE.test(f.id) && !fetchedIds.has(f.id));
  return [...fetched, ...localOnly];
}

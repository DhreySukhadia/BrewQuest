import type { BrewMethod } from '@/lib/api/types';
import { BREW_METHOD_LABELS } from '@/lib/brewquest-labels';

/** Everything `/brew-log` keeps in its address, so links, Back and reload all work. */
export interface BrewLogParams {
  /** The composer is open: `?new=1`, or `?coffeeId=…` to start with a coffee chosen. */
  composing: boolean;
  coffeeId: string | null;
  view: 'journal' | 'private';
  method: BrewMethod | null;
  page: number;
}

const isBrewMethod = (value: string | null): value is BrewMethod =>
  value !== null && Object.hasOwn(BREW_METHOD_LABELS, value);

export function parseBrewLogParams(params: { get(name: string): string | null }): BrewLogParams {
  const coffeeId = params.get('coffeeId')?.trim() || null;
  const method = params.get('method');
  const page = Number(params.get('page'));
  return {
    composing: coffeeId !== null || params.get('new') === '1',
    coffeeId,
    view: params.get('view') === 'private' ? 'private' : 'journal',
    method: isBrewMethod(method) ? method : null,
    page: Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1,
  };
}

export function brewLogHref(params: Partial<BrewLogParams>): string {
  const search = new URLSearchParams();
  if (params.coffeeId) search.set('coffeeId', params.coffeeId);
  else if (params.composing) search.set('new', '1');
  if (params.view === 'private') search.set('view', 'private');
  if (params.method) search.set('method', params.method);
  if (params.page && params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `/brew-log?${query}` : '/brew-log';
}

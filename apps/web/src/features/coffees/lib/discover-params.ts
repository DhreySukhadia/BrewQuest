import type {
  AttributeCategory,
  CoffeeFormat,
  CoffeeSearchSort,
  SearchCoffeesQuery,
} from '@/lib/api/types';

export const DISCOVER_PAGE_LIMIT = 12;

export const COFFEE_FORMATS: readonly CoffeeFormat[] = ['INSTANT', 'WHOLE_BEAN', 'GROUND'];

export const ATTRIBUTE_CATEGORIES: readonly AttributeCategory[] = [
  'FLAVOR',
  'AROMA',
  'BODY',
  'ACIDITY',
  'SWEETNESS',
  'BITTERNESS',
  'FINISH',
  'OTHER',
];

export const QUICK_SEARCH_CHIPS: readonly string[] = [
  'instant',
  'nutty caramel',
  'chocolate',
  'Ethiopia',
  'berry light',
];

const COFFEE_FORMAT_SET = new Set<string>(COFFEE_FORMATS);
const ATTRIBUTE_CATEGORY_SET = new Set<string>(ATTRIBUTE_CATEGORIES);

export interface DiscoverQueryState {
  q: string;
  format: CoffeeFormat[];
  roasterId: string;
  attributeId: string[];
  category: AttributeCategory | '';
  sort: CoffeeSearchSort;
  page: number;
}

export function getDefaultSort(q: string): CoffeeSearchSort {
  return q.trim().length > 0 ? 'relevance' : 'name';
}

function isCoffeeFormat(value: string): value is CoffeeFormat {
  return COFFEE_FORMAT_SET.has(value);
}

function isAttributeCategory(value: string): value is AttributeCategory {
  return ATTRIBUTE_CATEGORY_SET.has(value);
}

function isCoffeeSearchSort(value: string | null): value is CoffeeSearchSort {
  return value === 'relevance' || value === 'name' || value === 'newest';
}

export function parseDiscoverSearchParams(searchParams: {
  get(name: string): string | null;
  getAll(name: string): string[];
}): DiscoverQueryState {
  const q = (searchParams.get('q') ?? '').trim();

  const seenFormats = new Set<CoffeeFormat>();
  for (const raw of searchParams.getAll('format')) {
    if (isCoffeeFormat(raw) && !seenFormats.has(raw)) {
      seenFormats.add(raw);
    }
  }

  const roasterId = (searchParams.get('roasterId') ?? '').trim();

  const seenAttributes = new Set<string>();
  for (const raw of searchParams.getAll('attributeId')) {
    const trimmed = raw.trim();
    if (trimmed && !seenAttributes.has(trimmed)) {
      seenAttributes.add(trimmed);
    }
  }

  const rawCategory = (searchParams.get('category') ?? '').trim();
  const category = isAttributeCategory(rawCategory) ? rawCategory : '';

  const rawSort = searchParams.get('sort');
  let sort: CoffeeSearchSort = getDefaultSort(q);
  if (isCoffeeSearchSort(rawSort)) {
    sort = rawSort === 'relevance' && !q ? 'name' : rawSort;
  }

  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  return {
    q,
    format: Array.from(seenFormats),
    roasterId,
    attributeId: Array.from(seenAttributes),
    category,
    sort,
    page,
  };
}

export function buildDiscoverSearchString(state: DiscoverQueryState): string {
  const params = new URLSearchParams();
  const trimmedQ = state.q.trim();

  if (trimmedQ) {
    params.set('q', trimmedQ);
  }
  for (const fmt of state.format) {
    params.append('format', fmt);
  }
  if (state.roasterId) {
    params.set('roasterId', state.roasterId);
  }
  if (state.category) {
    params.set('category', state.category);
  }
  for (const id of state.attributeId) {
    params.append('attributeId', id);
  }

  const defaultSort = getDefaultSort(trimmedQ);
  if (state.sort && state.sort !== defaultSort) {
    params.set('sort', state.sort);
  }

  if (state.page > 1) {
    params.set('page', String(state.page));
  }

  return params.toString();
}

export function toSearchCoffeesQuery(state: DiscoverQueryState): SearchCoffeesQuery {
  return {
    q: state.q || undefined,
    format: state.format.length > 0 ? state.format : undefined,
    roasterId: state.roasterId || undefined,
    attributeId: state.attributeId.length > 0 ? state.attributeId : undefined,
    category: state.category || undefined,
    sort: state.sort,
    page: state.page,
    limit: DISCOVER_PAGE_LIMIT,
  };
}

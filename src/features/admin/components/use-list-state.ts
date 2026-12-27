'use client';
import { useCallback, useMemo } from 'react';
import { parseAsString, parseAsInteger, useQueryStates } from 'nuqs';

/**
 * The state of a list, held in the URL.
 *
 * Search, filters and the cursor stack all live in the query string, so a
 * filtered view can be reloaded, bookmarked and shared. The cursor stack is
 * kept as a list of "at|id" pairs: stepping back pops one rather than
 * re-counting from the start.
 */
export function useListState(defaults?: { perPage?: number }) {
  const [state, setState] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      status: parseAsString.withDefault(''),
      type: parseAsString.withDefault(''),
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
      sort: parseAsString.withDefault(''),
      dir: parseAsString.withDefault('desc'),
      per: parseAsInteger.withDefault(defaults?.perPage ?? 25),
      /** Cursor stack, newest last: "at~id,at~id". Empty means first page. */
      cur: parseAsString.withDefault(''),
    },
    { history: 'replace', shallow: false, clearOnDefault: true },
  );

  // Memoised: it is a dependency of the paging callbacks below, and a
  // fresh array each render would rebuild them every time.
  const stack = useMemo(
    () => (state.cur ? state.cur.split(',').filter(Boolean) : []),
    [state.cur],
  );
  const current = stack.at(-1);
  const [cursorAt, cursorId] = current ? current.split('~') : [undefined, undefined];

  /** Changing a filter always returns to the first page. */
  const setFilter = useCallback(
    (patch: Partial<typeof state>) => {
      void setState({ ...patch, cur: '' });
    },
    [setState],
  );

  const next = useCallback(
    (last: { created_at: string; id: string } | undefined) => {
      if (!last) return;
      void setState({ cur: [...stack, `${last.created_at}~${last.id}`].join(',') });
    },
    [setState, stack],
  );

  const prev = useCallback(() => {
    void setState({ cur: stack.slice(0, -1).join(',') });
  }, [setState, stack]);

  const reset = useCallback(() => {
    void setState({ q: '', status: '', type: '', from: '', to: '', cur: '' });
  }, [setState]);

  const toggleSort = useCallback(
    (by: string) => {
      const dir = state.sort === by && state.dir === 'desc' ? 'asc' : 'desc';
      void setState({ sort: by, dir, cur: '' });
    },
    [setState, state.sort, state.dir],
  );

  return {
    ...state,
    cursorAt: cursorAt || undefined,
    cursorId: cursorId || undefined,
    hasPrev: stack.length > 0,
    setFilter,
    next,
    prev,
    reset,
    toggleSort,
    sortState: state.sort ? { by: state.sort, dir: state.dir as 'asc' | 'desc' } : undefined,
  };
}

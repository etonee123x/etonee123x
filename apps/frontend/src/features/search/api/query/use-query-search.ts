import { queryOptions, useQuery } from '@tanstack/react-query';
import type { UseQueryOptions } from '@tanstack/react-query';
import { search } from '../search';
import { SEARCH_MODULES } from '@/shared/config/search-modules';

const searchQueryKey = (query: string) => {
  return ['search', query] as const;
};

/**
 * Runs a search query with caller options while keeping its key and fetcher fixed.
 */
export const useQuerySearch = (
  query: string,
  options: Omit<
    UseQueryOptions<
      Awaited<ReturnType<typeof search>>,
      Error,
      Awaited<ReturnType<typeof search>>,
      ReturnType<typeof searchQueryKey>
    >,
    'queryKey' | 'queryFn'
  > = {},
) => {
  return useQuery({
    ...queryOptions({
      queryKey: searchQueryKey(query),
      queryFn: ({ signal }) => {
        return search({ q: query, modules: JSON.stringify(SEARCH_MODULES) }, { signal });
      },
    }),
    ...options,
  });
};

import { client } from '@/shared/api/client';
import type { paths } from '@/shared/api/openapi';

/**
 * Forwards request options to fetch so React Query can abort stale searches.
 */
export const search = async (
  query: NonNullable<paths['/search']['get']['parameters']['query']>,
  options: Omit<Parameters<(typeof client)['/search']['GET']>[0], 'params'> = {},
) => {
  const response = await client['/search'].GET({ params: { query }, ...options });

  if (response.data) {
    return response.data;
  }

  throw new Error(response.error.message);
};

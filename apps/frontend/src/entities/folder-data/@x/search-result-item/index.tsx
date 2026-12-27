import type { components } from '@/shared/api/openapi';
import { SEARCH_MODULES } from '@/shared/config/search-modules';
import { FolderDataSearchResult } from './search-result-item';

/** Exposes explorer-specific rendering to the search-result entity through its cross-import API. */
export const getSearchResultItemHandlerOrNull = (searchResultItem: components['schemas']['SearchResultItem']) => {
  if (searchResultItem.kind !== 'FOLDER_DATA_ITEM') {
    return null;
  }

  return {
    toKey: () => {
      return searchResultItem.data.path;
    },
    toHref: () => {
      return `${SEARCH_MODULES.explorer.slugPrefix}${searchResultItem.data.path}`;
    },
    Component: ({ query }: { query: string }) => {
      return <FolderDataSearchResult item={searchResultItem.data} query={query} />;
    },
  };
};

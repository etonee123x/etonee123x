import dynamic from 'next/dynamic';
import type { components } from '@/shared/api/openapi';
import { ITEM_TYPES } from '../../../model/item-types';

const FolderSearchResult = dynamic(() => {
  return import('./search-result-item-folder-view').then((module) => {
    return module.FolderSearchResult;
  });
});

/** Selects the lazy folder layout only for folder results. */
export const getFolderSearchResultHandlerOrNull = (
  item: components['schemas']['SearchResultItemFolderDataItem']['data'],
) => {
  if (item.itemType !== ITEM_TYPES.FOLDER) {
    return null;
  }

  return {
    Component: ({ query }: { query: string }) => {
      return <FolderSearchResult item={item} query={query} />;
    },
  };
};

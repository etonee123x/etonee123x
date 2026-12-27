import dynamic from 'next/dynamic';
import type { components } from '@/shared/api/openapi';
import { FILE_TYPES } from '@/entities/file/@x/folder-data';
import { ITEM_TYPES } from '../../../model/item-types';

const UnknownSearchResult = dynamic(() => {
  return import('./search-result-item-unknown-view').then((module) => {
    return module.UnknownSearchResult;
  });
});

/** Selects the lazy generic layout only for unknown files. */
export const getUnknownSearchResultHandlerOrNull = (
  item: components['schemas']['SearchResultItemFolderDataItem']['data'],
) => {
  if (item.itemType !== ITEM_TYPES.FILE || item.fileType !== FILE_TYPES.UNKNOWN) {
    return null;
  }

  return {
    Component: ({ query }: { query: string }) => {
      return <UnknownSearchResult item={item} query={query} />;
    },
  };
};

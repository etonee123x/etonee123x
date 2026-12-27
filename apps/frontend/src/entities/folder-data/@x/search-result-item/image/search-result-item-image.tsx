import dynamic from 'next/dynamic';
import type { components } from '@/shared/api/openapi';
import { FILE_TYPES } from '@/entities/file/@x/folder-data';
import { ITEM_TYPES } from '../../../model/item-types';

const ImageSearchResult = dynamic(() => {
  return import('./search-result-item-image-view').then((module) => {
    return module.ImageSearchResult;
  });
});

/** Selects the lazy image layout only for image files. */
export const getImageSearchResultHandlerOrNull = (
  item: components['schemas']['SearchResultItemFolderDataItem']['data'],
) => {
  if (item.itemType !== ITEM_TYPES.FILE || item.fileType !== FILE_TYPES.IMAGE) {
    return null;
  }

  return {
    Component: ({ query }: { query: string }) => {
      return <ImageSearchResult item={item} query={query} />;
    },
  };
};

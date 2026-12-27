import dynamic from 'next/dynamic';
import type { components } from '@/shared/api/openapi';
import { FILE_TYPES } from '@/entities/file/@x/folder-data';
import { ITEM_TYPES } from '../../../model/item-types';

const VideoSearchResult = dynamic(() => {
  return import('./search-result-item-video-view').then((module) => {
    return module.VideoSearchResult;
  });
});

/** Selects the lazy video layout only for video files. */
export const getVideoSearchResultHandlerOrNull = (
  item: components['schemas']['SearchResultItemFolderDataItem']['data'],
) => {
  if (item.itemType !== ITEM_TYPES.FILE || item.fileType !== FILE_TYPES.VIDEO) {
    return null;
  }

  return {
    Component: ({ query }: { query: string }) => {
      return <VideoSearchResult item={item} query={query} />;
    },
  };
};

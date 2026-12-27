import dynamic from 'next/dynamic';
import type { components } from '@/shared/api/openapi';
import { FILE_TYPES } from '@/entities/file/@x/folder-data';
import { ITEM_TYPES } from '../../../model/item-types';

const AudioSearchResult = dynamic(() => {
  return import('./search-result-item-audio-view').then((module) => {
    return module.AudioSearchResult;
  });
});

/** Selects the lazy audio layout only for audio files. */
export const getAudioSearchResultHandlerOrNull = (
  item: components['schemas']['SearchResultItemFolderDataItem']['data'],
) => {
  if (item.itemType !== ITEM_TYPES.FILE || item.fileType !== FILE_TYPES.AUDIO) {
    return null;
  }

  return {
    Component: ({ query }: { query: string }) => {
      return <AudioSearchResult item={item} query={query} />;
    },
  };
};

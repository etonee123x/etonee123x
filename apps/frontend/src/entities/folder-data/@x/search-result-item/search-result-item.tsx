'use client';

import type { components } from '@/shared/api/openapi';
import { throwError } from '@/shared/utils/throw-error';
import { getFolderSearchResultHandlerOrNull } from './folder/search-result-item-folder';
import { getImageSearchResultHandlerOrNull } from './image/search-result-item-image';
import { getAudioSearchResultHandlerOrNull } from './audio/search-result-item-audio';
import { getVideoSearchResultHandlerOrNull } from './video/search-result-item-video';
import { getUnknownSearchResultHandlerOrNull } from './unknown/search-result-item-unknown';

// Each getter checks its type and loads its view only when selected.
const searchResultHandlerGetters = [
  getFolderSearchResultHandlerOrNull,
  getImageSearchResultHandlerOrNull,
  getAudioSearchResultHandlerOrNull,
  getVideoSearchResultHandlerOrNull,
  getUnknownSearchResultHandlerOrNull,
];

/** Selects a result layout from the folder or file type. */
export const FolderDataSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['SearchResultItemFolderDataItem']['data'];
  query: string;
}) => {
  for (const getHandler of searchResultHandlerGetters) {
    const handler = getHandler(item);
    if (handler) {
      return <handler.Component query={query} />;
    }
  }

  return throwError('Unsupported folder data search result');
};

import type { components } from '@/shared/api/openapi';
import { getSearchResultItemHandlerOrNull as getSearchResultItemHandlerPostOrNull } from '@/entities/post/@x/search-result-item';
import { getSearchResultItemHandlerOrNull as getSearchResultItemHandlerFolderDataItemOrNull } from '@/entities/folder-data/@x/search-result-item';
import { throwError } from '@/shared/utils/throw-error';

const searchResultItemHandlersGetters = [
  getSearchResultItemHandlerPostOrNull,
  getSearchResultItemHandlerFolderDataItemOrNull,
];

export const getSearchResultItemHandler = (searchResultItem: components['schemas']['SearchResultItem']) => {
  for (const getSearchResultItemHandler of searchResultItemHandlersGetters) {
    const handlerOrNull = getSearchResultItemHandler(searchResultItem);

    if (handlerOrNull) {
      return handlerOrNull;
    }
  }

  return throwError();
};

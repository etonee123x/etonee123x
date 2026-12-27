import { File } from 'lucide-react';
import type { components } from '@/shared/api/openapi';
import { IconSearchResult } from '../search-result-icon';

/** Gives unsupported file types a generic file result. */
export const UnknownSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['FolderDataItemUnknown'];
  query: string;
}) => {
  return <IconSearchResult item={item} query={query} Icon={File} />;
};

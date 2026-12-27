import { Folder } from 'lucide-react';
import type { components } from '@/shared/api/openapi';
import { IconSearchResult } from '../search-result-icon';

/** Identifies folder results without displaying file-specific metadata. */
export const FolderSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['FolderDataItemFolder'];
  query: string;
}) => {
  return <IconSearchResult item={item} query={query} Icon={Folder} />;
};

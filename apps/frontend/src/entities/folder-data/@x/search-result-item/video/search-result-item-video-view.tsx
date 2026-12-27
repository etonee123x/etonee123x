import { Video } from 'lucide-react';
import type { components } from '@/shared/api/openapi';
import { IconSearchResult } from '../search-result-icon';

/** Identifies video results without loading the video itself. */
export const VideoSearchResult = ({
  item,
  query,
}: {
  item: components['schemas']['FolderDataItemVideo'];
  query: string;
}) => {
  return <IconSearchResult item={item} query={query} Icon={Video} />;
};

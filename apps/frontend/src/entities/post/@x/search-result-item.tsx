import type { components } from '@/shared/api/openapi';
import { Music } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { BaseVideo } from '@/shared/ui/base-video';
import Image from 'next/image';
import { SearchHighlight } from '@/shared/ui/search-highlight';
import { SEARCH_MODULES } from '@/shared/config/search-modules';

/** Shows a compact post preview inside the surrounding command item. */
const PostSearchResult = ({
  post,
  preview,
  query,
}: {
  post: components['schemas']['PostResponse'];
  preview: string | null;
  query: string;
}) => {
  const t = useTranslations('PostSearchResult');
  const { relativeTime } = useFormatter();

  const now = useNow();

  // Prefer visual media over audio; unknown attachments leave space for the excerpt.
  const attachment =
    post.attachments.find((file) => {
      return file.fileType === 'IMAGE' || file.fileType === 'VIDEO';
    }) ??
    post.attachments.find((file) => {
      return file.fileType === 'AUDIO';
    });

  const excerpt = (preview ?? post.text).trim();

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {attachment && (
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          {attachment.fileType === 'IMAGE' && (
            <Image
              src={attachment.src}
              alt=""
              width={attachment.metadata.width}
              height={attachment.metadata.height}
              className="size-full object-cover"
            />
          )}
          {/* Load frame data for the preview without allowing playback or interaction. */}
          {attachment.fileType === 'VIDEO' && (
            <BaseVideo
              src={attachment.src}
              width={attachment.metadata.width}
              height={attachment.metadata.height}
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
              className="pointer-events-none size-full [&>video]:size-full [&>video]:object-cover"
              onPlay={(event) => {
                event.currentTarget.pause();
              }}
            />
          )}
          {attachment.fileType === 'AUDIO' && <Music aria-hidden="true" />}
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        {/* Keep system attachment counts outside the clamped post text. */}
        <div className="flex min-w-0 items-start gap-2 text-sm leading-snug">
          {excerpt && (
            <div className="line-clamp-2 min-w-0 flex-1 font-medium whitespace-pre-line wrap-break-word">
              {preview ? <SearchHighlight text={preview} query={query} /> : excerpt}
            </div>
          )}
          {post.attachments.length > 0 && (
            <span className="shrink-0 text-muted-foreground italic whitespace-nowrap">
              {t('attachmentCount', { count: post.attachments.length })}
            </span>
          )}
        </div>
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">
            <SearchHighlight text={`${SEARCH_MODULES.blog.slugPrefix}/${post.slug}`} query={query} />
          </span>
          {/* Relative time avoids date shifts caused by fixed time zones. */}
          <time className="ms-auto shrink-0" dateTime={new Date(post._meta.createdAt).toISOString()}>
            {relativeTime(post._meta.createdAt, now)}
          </time>
        </div>
      </div>
    </div>
  );
};

/** Exposes post-specific rendering to the search-result entity through its cross-import API. */
export const getSearchResultItemHandlerOrNull = (searchResultItem: components['schemas']['SearchResultItem']) => {
  if (searchResultItem.kind !== 'POST') {
    return null;
  }

  return {
    toKey: () => {
      return searchResultItem.data.slug;
    },
    toHref: () => {
      return `${SEARCH_MODULES.blog.slugPrefix}/${searchResultItem.data.slug}`;
    },
    Component: ({ query }: { query: string }) => {
      return <PostSearchResult post={searchResultItem.data} preview={searchResultItem.preview} query={query} />;
    },
  };
};

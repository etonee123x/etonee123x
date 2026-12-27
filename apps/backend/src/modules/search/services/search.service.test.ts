import { describe, expect, it, vi } from 'vitest';

import { SearchService } from '@/modules/search/services/search.service';

describe('SearchService', () => {
  it('combines matching posts and content, sorts by creation time, and paginates', async () => {
    const fileResult = {
      kind: 'FOLDER_DATA_ITEM' as const,
      data: {
        name: 'music.mp3',
        path: '/music.mp3',
        size: 1,
        extension: 'mp3',
        itemType: 'FILE' as const,
        src: '/content/music.mp3',
        fileType: 'AUDIO',
        _meta: { createdAt: 5, updatedAt: 5 },
      },
    };
    const postsService = {
      searchPosts: vi.fn(async () => {
        return [
          {
            data: {
              _meta: { id: 'post-1', createdAt: 1, updatedAt: 4 },
              slug: 'music-post',
              text: 'About audio',
              attachments: [],
            },
            preview: null,
          },
        ];
      }),
    };
    const folderDataService = {
      searchContent: vi.fn(async () => {
        return [fileResult.data];
      }),
    };
    const service = new SearchService({
      postsService: postsService as never,
      folderDataService: folderDataService as never,
    });

    const result = await service.search({
      query: ' Music ',
      limit: 1,
      offset: 0,
      modules: { blog: { slugPrefix: '/blog' }, explorer: { slugPrefix: '/explorer' } },
    });

    expect(postsService.searchPosts).toHaveBeenCalledWith({ query: 'music', slugPrefix: '/blog' });
    expect(folderDataService.searchContent).toHaveBeenCalledWith({
      query: 'music',
      slugPrefix: '/explorer',
    });
    expect(result).toEqual({
      total: 2,
      results: [fileResult],
    });
  });

  it('returns post previews from the posts service', async () => {
    const post = { _meta: { id: '1', createdAt: 1, updatedAt: 1 }, slug: 'one', text: 'Music here', attachments: [] };
    const service = new SearchService({
      postsService: { searchPosts: vi.fn().mockResolvedValue([{ data: post, preview: 'Music here' }]) } as never,
      folderDataService: { searchContent: vi.fn().mockResolvedValue([]) } as never,
    });

    const result = await service.search({
      query: 'music',
      limit: 10,
      offset: 0,
      modules: { blog: { slugPrefix: '/blog' } },
    });

    expect(result.results[0]).toEqual({
      kind: 'POST',
      data: post,
      preview: 'Music here',
    });
  });

  it('merges each complete module configuration with the query', async () => {
    const postsService = { searchPosts: vi.fn().mockResolvedValue([]) };
    const folderDataService = { searchContent: vi.fn().mockResolvedValue([]) };
    const service = new SearchService({
      postsService: postsService as never,
      folderDataService: folderDataService as never,
    });

    const modules = {
      blog: { slugPrefix: '/blog', extra: 'blog option' },
      explorer: { slugPrefix: '/explorer', extra: 'explorer option' },
    };

    await service.search({
      query: ' /BLOG ',
      limit: 10,
      offset: 0,
      modules,
    });

    expect(postsService.searchPosts).toHaveBeenCalledWith({ query: '/blog', ...modules.blog });
    expect(folderDataService.searchContent).toHaveBeenCalledWith({ query: '/blog', ...modules.explorer });
  });

  it('searches only explicitly configured modules', async () => {
    const postsService = { searchPosts: vi.fn().mockResolvedValue([]) };
    const folderDataService = { searchContent: vi.fn().mockResolvedValue([]) };
    const service = new SearchService({
      postsService: postsService as never,
      folderDataService: folderDataService as never,
    });

    await service.search({ query: 'music', limit: 10, offset: 0, modules: { blog: { slugPrefix: '/blog' } } });
    expect(postsService.searchPosts).toHaveBeenCalledOnce();
    expect(folderDataService.searchContent).not.toHaveBeenCalled();

    postsService.searchPosts.mockClear();
    await service.search({ query: 'music', limit: 10, offset: 0, modules: { explorer: { slugPrefix: '/explorer' } } });
    expect(postsService.searchPosts).not.toHaveBeenCalled();
    expect(folderDataService.searchContent).toHaveBeenCalledOnce();
  });
});

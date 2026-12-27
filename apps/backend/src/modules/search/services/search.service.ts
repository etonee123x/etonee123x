import type { FolderDataService } from '@/modules/folder-data/services/folder-data.service';
import type { PostsService } from '@/modules/posts/services/posts.service';
import type { SearchModules } from '@/shared/domain/search/search.domain';

export class SearchService {
  private readonly folderDataService: FolderDataService;
  private readonly postsService: PostsService;

  constructor(parameters: { postsService: PostsService; folderDataService: FolderDataService }) {
    this.postsService = parameters.postsService;
    this.folderDataService = parameters.folderDataService;
  }

  /**
   * Searches only configured modules, then combines results with shared pagination.
   */
  async search(parameters: { query: string; limit: number; offset: number; modules: SearchModules }) {
    const normalizedQuery = parameters.query.trim().toLowerCase();

    const [
      //
      posts,
      folderDataItems,
    ] = await Promise.all([
      parameters.modules.blog
        ? this.postsService.searchPosts({ ...parameters.modules.blog, query: normalizedQuery })
        : [],
      parameters.modules.explorer
        ? this.folderDataService.searchContent({
            ...parameters.modules.explorer,
            query: normalizedQuery,
          })
        : [],
    ]);

    const searchResultItems = [
      ...posts.map((post) => {
        return { kind: 'POST' as const, ...post };
      }),
      ...folderDataItems.map((folderDataItem) => {
        return { kind: 'FOLDER_DATA_ITEM' as const, data: folderDataItem };
      }),
    ].toSorted((searchResultItem1, searchResultItem2) => {
      return searchResultItem2.data._meta.createdAt - searchResultItem1.data._meta.createdAt;
    });

    return {
      total: searchResultItems.length,
      results: searchResultItems.slice(parameters.offset, parameters.offset + parameters.limit),
    };
  }
}

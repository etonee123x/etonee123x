import { Module } from '@/shared/module';
import type { FolderDataService } from '@/modules/folder-data/services/folder-data.service';
import type { PostsService } from '@/modules/posts/services/posts.service';
import { SearchController } from './controllers/search.controller';
import { SearchService } from './services/search.service';

export class SearchModule extends Module {
  /**
   * Composes search from the existing post and content services.
   */
  constructor(parameters: { postsService: PostsService; folderDataService: FolderDataService }) {
    const searchService = new SearchService(parameters);
    const searchController = new SearchController({ searchService });

    super({ controller: searchController });
  }
}

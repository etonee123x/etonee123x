import { Module } from '@/shared/module';
import { PostsController } from './controllers/posts.controller';
import { PostsService } from './services/posts.service';
import { PostsFsDatabaseRepo } from './repos/posts-fs-database.repo';
import { FilesService } from '@/infrastructure/files/services/files.service';
import { FsFilesStorage } from '@/infrastructure/files/storages/fs-files-storage';
import { FileInspector } from '@/infrastructure/files/inspectors/file-inspector';
import { AudioFileInspector } from '@/infrastructure/files/inspectors/audio.file-inspector';
import { VideoFileInspector } from '@/infrastructure/files/inspectors/video.file-inspector';
import { ImageFileInspector } from '@/infrastructure/files/inspectors/image.file-inspector';
import { UnknownFileInspector } from '@/infrastructure/files/inspectors/unknown.file-inspector';
import { FilesLocation } from '@/infrastructure/files/locations/files-location';
import { FileInspectorCacheService } from '@/infrastructure/files/services/file-inspector-cache.service';
import { FsDatabaseFile } from '@/infrastructure/fs-database-file';
import type { Post } from './entities/post.entity';
import { appConfig } from '@/config/app-config';
import { PostSlugGenerator } from './services/post-slug-generator';
import { TagRevalidator } from '@/infrastructure/revalidation/tag-revalidator';

export class PostsModule extends Module {
  /**
   * Shared post service consumed by the posts and search controllers.
   */
  readonly postsService: PostsService;

  constructor() {
    const uploadsPath = appConfig.uploadsPath;

    const filesLocation = new FilesLocation({ fs: uploadsPath, src: '/uploads' });

    const fsDatabaseFile = new FsDatabaseFile<Post>({ fileName: 'posts.json' });

    const postsRepo = new PostsFsDatabaseRepo({ fsDatabaseFile });

    const filesStorage = new FsFilesStorage({ filesLocation });

    // Upload inspection does not persist extracted covers yet; folder-data owns cover generation for now.
    const audioFileInspector = new AudioFileInspector({ filesStorage, audioCoverService: null });
    const videoFileInspector = new VideoFileInspector({ filesStorage });
    const imageFileInspector = new ImageFileInspector({ filesStorage });
    const unknownFileInspector = new UnknownFileInspector({ filesStorage });

    const fileInspector = new FileInspector({
      fileInspectors: {
        audioFileInspector,
        videoFileInspector,
        imageFileInspector,
        unknownFileInspector,
      },
      filesStorage,
    });

    // Cache service exists only when persistent cache storage is configured.
    const fileInspectorCacheService = appConfig.fileInspectorCachePath
      ? new FileInspectorCacheService({ directory: appConfig.fileInspectorCachePath })
      : null;

    const filesService = new FilesService({
      filesStorage,
      fileInspector,
      fileInspectorCacheService,
    });

    const postSlugGenerator = new PostSlugGenerator();

    const tagRevalidator = new TagRevalidator({
      nextServerUrl: appConfig.nextServerUrl,
      secret: appConfig.revalidateSecret,
    });

    const postsService = new PostsService({
      postsRepo,
      filesService,
      postSlugGenerator,
      tagRevalidator,
    });

    const postsController = new PostsController({ postsService });

    super({ controller: postsController });
    this.postsService = postsService;
  }
}

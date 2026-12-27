import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import { nonNullable } from '@/utils/non-nullable';
import type { PostsRepo } from '../repos/posts.repo';
import type { CursorPage } from '@/shared/types/cursor-page';
import type { Post } from '../entities/post.entity';
import type { FilesService } from '@/infrastructure/files/services/files.service';
import { AppError } from '@/shared/errors/app.error';
import type { StoredFile } from '@/shared/domain/stored-file/stored-file';
import type { PostSlugGenerator } from './post-slug-generator';
import type { TagRevalidator } from '@/infrastructure/revalidation/tag-revalidator';
import { logger } from '@/shared/logger';
import type { SearchModules } from '@/shared/domain/search/search.domain';

export class PostsService {
  /**
  Maximum accepted multipart request body, including fields and framing.
  */
  static readonly MAX_POST_BODY_SIZE_BYTES = 220 * 1024 * 1024;

  /**
  Maximum combined size of retained and uploaded post attachments.
  */
  static readonly MAX_POST_ATTACHMENTS_SIZE_BYTES = 200 * 1024 * 1024;

  /**
  Maximum number of characters allowed in post text.
  */
  static readonly MAX_POST_TEXT_LENGTH = 10_000;

  /**
  Maximum graphemes included before and after a search match.
  */
  private static readonly POST_PREVIEW_CONTEXT = { before: 35, after: 80 } as const;

  /**
   * Returns a short excerpt around the first text match, preserving the original casing.
   */
  private static getPostPreview(text: string, query: string) {
    const index = text.toLowerCase().indexOf(query);

    if (index === -1) {
      return null;
    }

    // Map lowercase offsets back to the original text because case conversion can expand characters.
    const characters = Array.from(
      new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
      ({ segment }) => {
        return segment;
      },
    );
    let lowerOffset = 0;
    let startIndex = 0;
    let endIndex = characters.length;
    for (const [characterIndex, character] of characters.entries()) {
      const nextOffset = lowerOffset + character.toLowerCase().length;
      if (lowerOffset <= index && index < nextOffset) {
        startIndex = characterIndex;
      }
      if (lowerOffset < index + query.length && index + query.length <= nextOffset) {
        endIndex = characterIndex + 1;
        break;
      }
      lowerOffset = nextOffset;
    }

    const start = Math.max(0, startIndex - this.POST_PREVIEW_CONTEXT.before);
    const end = Math.min(characters.length, endIndex + this.POST_PREVIEW_CONTEXT.after);
    const excerpt = characters.slice(start, end).join('').replaceAll(/\s+/g, ' ').trim();

    return [...(start > 0 ? ['...'] : []), excerpt, ...(end < characters.length ? ['...'] : [])].join('');
  }

  private readonly postsRepo: PostsRepo;
  private readonly filesService: FilesService;
  private readonly postSlugGenerator: PostSlugGenerator;
  private readonly tagRevalidator: TagRevalidator;

  constructor(parameters: {
    postsRepo: PostsRepo;
    filesService: FilesService;
    postSlugGenerator: PostSlugGenerator;
    tagRevalidator: TagRevalidator;
  }) {
    this.postsRepo = parameters.postsRepo;
    this.filesService = parameters.filesService;
    this.postSlugGenerator = parameters.postSlugGenerator;
    this.tagRevalidator = parameters.tagRevalidator;
  }

  /**
  Preserve committed post mutations if the separate Next.js cache request fails.
  */
  private async revalidatePosts(): Promise<void> {
    try {
      await this.tagRevalidator.revalidate('posts');
    } catch (error) {
      logger.warn(`Posts cache revalidation failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async getKeyByFile(file: Express.Multer.File) {
    const fileType = await fileTypeFromBuffer(file.buffer);
    return [randomUUID(), ...(fileType ? [fileType.ext] : [])].join('.');
  }

  /**
   * Delegates unique slug generation using slugs already stored in the database.
   */
  private async getPostSlug(text: string): Promise<string> {
    const { rows } = await this.postsRepo.findAllPosts();
    return this.postSlugGenerator.generate({
      text,
      currentDate: new Date(),
      existingSlugs: rows.map((post) => {
        return post.slug;
      }),
    });
  }

  /**
  Resolve retained attachments from storage and reject client references to unrelated files.
  */
  private getRetainedAttachments(post: Post, attachmentIds: Array<string | null>): Array<StoredFile | null> {
    return attachmentIds.map((attachmentId) => {
      if (attachmentId === null) {
        return null;
      }

      const storedAttachment = post.attachments.find((attachment) => {
        return attachment.name === attachmentId;
      });

      if (!storedAttachment) {
        throw new AppError(400, 'Attachment does not belong to this post');
      }

      return storedAttachment;
    });
  }

  /**
  Enforce the combined stored and new attachment size limit.
  */
  private validateAttachmentsSize(retainedAttachments: Array<StoredFile | null>, files: Array<Express.Multer.File>) {
    const totalAttachmentSize =
      retainedAttachments.reduce((total, attachment) => {
        return total + (attachment?.size ?? 0);
      }, 0) +
      files.reduce((total, file) => {
        return total + file.size;
      }, 0);

    if (totalAttachmentSize > PostsService.MAX_POST_ATTACHMENTS_SIZE_BYTES) {
      throw new AppError(413, 'Payload Too Large');
    }
  }

  /**
   * Returns matching posts with excerpts, using the module's route prefix.
   */
  async searchPosts(parameters: { query: string } & NonNullable<SearchModules['blog']>) {
    const posts = await this.postsRepo.searchPosts(parameters);
    const query = parameters.query.toLowerCase();

    return posts.map((post) => {
      return { data: post, preview: PostsService.getPostPreview(post.text, query) };
    });
  }

  /**
   * Returns all posts or paginated slice based on pageSize and cursor parameters.
   */
  async getPosts(parameters: {
    cursorPrevious: string | null;
    cursorNext: string | null;
    slug: string | null;
    pageSize: number | null;
  }): Promise<CursorPage<Post>> {
    const pageSize = parameters.pageSize ?? 10;

    if (parameters.slug) {
      const posts = await this.postsRepo.findPostsAroundPostSlug({
        slug: parameters.slug,
        pageSize,
      });
      if (!posts) {
        throw new AppError(404, 'Posts was not found');
      }

      return posts;
    }

    if (parameters.cursorPrevious) {
      const posts = await this.postsRepo.findPostsByCursorPrevious({
        cursorPrevious: parameters.cursorPrevious,
        pageSize,
      });
      if (!posts) {
        throw new AppError(404, 'Posts was not found');
      }

      return posts;
    }

    if (parameters.cursorNext) {
      const posts = await this.postsRepo.findPostsByCursorNext({
        cursorNext: parameters.cursorNext,
        pageSize,
      });
      if (!posts) {
        throw new AppError(404, 'Posts was not found');
      }

      return posts;
    }

    if (parameters.pageSize === null) {
      return this.postsRepo.findAllPosts();
    }

    return this.postsRepo.findFirstPosts({ pageSize: parameters.pageSize });
  }

  async createPost(parameters: { text: string; files: Array<globalThis.Express.Multer.File> }): Promise<Post> {
    this.validateAttachmentsSize([], parameters.files);

    const uploadedAttachments: Array<StoredFile> = [];
    let post: Post;

    try {
      for (const file of parameters.files) {
        const uploaded = await this.filesService.upload({
          buffer: file.buffer,
          key: await this.getKeyByFile(file),
        });
        uploadedAttachments.push(uploaded);
      }

      post = await this.postsRepo.createPost({
        slug: await this.getPostSlug(parameters.text),
        attachments: uploadedAttachments,
        text: parameters.text,
      });
    } catch (error) {
      await Promise.all(
        uploadedAttachments.map(async (attachment) => {
          try {
            await this.filesService.delete({ key: attachment.name });
          } catch {
            // ignore cleanup errors
          }
        }),
      );

      throw error;
    }

    await this.revalidatePosts();
    return post;
  }

  async updatePostById(parameters: {
    id: string;
    files: Array<globalThis.Express.Multer.File>;
    attachmentsIds: Array<string | null>;
    text: string;
  }): Promise<Post> {
    const postOld = await this.postsRepo.findPostById({ id: parameters.id });
    const retainedAttachments = this.getRetainedAttachments(postOld, parameters.attachmentsIds);

    this.validateAttachmentsSize(retainedAttachments, parameters.files);

    const newlyUploaded: Array<StoredFile> = [];
    let fileIndex = 0;
    let updatedPost: Post;

    try {
      const attachments: Array<StoredFile> = [];

      for (const attachmentInput of retainedAttachments) {
        if (attachmentInput) {
          attachments.push(attachmentInput);
        } else if (fileIndex < parameters.files.length) {
          const file = nonNullable(parameters.files[fileIndex++]);
          const uploaded = await this.filesService.upload({
            buffer: file.buffer,
            key: await this.getKeyByFile(file),
          });
          newlyUploaded.push(uploaded);
          attachments.push(uploaded);
        }
      }

      while (fileIndex < parameters.files.length) {
        const file = nonNullable(parameters.files[fileIndex++]);
        const uploaded = await this.filesService.upload({
          buffer: file.buffer,
          key: await this.getKeyByFile(file),
        });
        newlyUploaded.push(uploaded);
        attachments.push(uploaded);
      }

      updatedPost = await this.postsRepo.updatePostById({
        id: parameters.id,
        text: parameters.text,
        attachments,
      });

      const attachmentsToDelete = postOld.attachments.filter((attachmentInOldPost) => {
        return attachments.every((attachmentInNewPost) => {
          return attachmentInNewPost.src !== attachmentInOldPost.src;
        });
      });

      await Promise.all(
        attachmentsToDelete.map(async (attachment) => {
          try {
            await this.filesService.delete({ key: attachment.name });
          } catch {
            // ignore cleanup errors
          }
        }),
      );
    } catch (error) {
      await Promise.all(
        newlyUploaded.map(async (attachment) => {
          try {
            await this.filesService.delete({ key: attachment.name });
          } catch {
            // ignore cleanup errors
          }
        }),
      );

      throw error;
    }

    await this.revalidatePosts();
    return updatedPost;
  }

  async deletePostById(parameters: { id: string }): Promise<Post> {
    const post = await this.postsRepo.deletePostById({ id: parameters.id });

    await Promise.all(
      post.attachments.map(async (attachment) => {
        try {
          await this.filesService.delete({ key: attachment.name });
        } catch {
          // ignore cleanup errors
        }
      }),
    );

    await this.revalidatePosts();
    return post;
  }
}

import { describe, expect, it, vi } from 'vitest';

vi.mock('file-type', () => {
  return {
    fileTypeFromBuffer: vi.fn(),
  };
});

import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '@/shared/errors/app.error';
import { PostsService } from '@/modules/posts/services/posts.service';
import { PostSlugGenerator } from '@/modules/posts/services/post-slug-generator';

interface MockedPostsRepo {
  findAllPosts: ReturnType<typeof vi.fn>;
  searchPosts: ReturnType<typeof vi.fn>;
  findFirstPosts: ReturnType<typeof vi.fn>;
  findPostsAroundPostSlug: ReturnType<typeof vi.fn>;
  findPostsByCursorPrevious: ReturnType<typeof vi.fn>;
  findPostsByCursorNext: ReturnType<typeof vi.fn>;
  findPostById: ReturnType<typeof vi.fn>;
  createPost: ReturnType<typeof vi.fn>;
  updatePostById: ReturnType<typeof vi.fn>;
  deletePostById: ReturnType<typeof vi.fn>;
}

interface MockedFilesService {
  upload: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
}

const buildService = () => {
  const postsRepo: MockedPostsRepo = {
    findAllPosts: vi.fn().mockResolvedValue({ rows: [] }),
    searchPosts: vi.fn().mockResolvedValue([]),
    findFirstPosts: vi.fn(),
    findPostsAroundPostSlug: vi.fn(),
    findPostsByCursorPrevious: vi.fn(),
    findPostsByCursorNext: vi.fn(),
    findPostById: vi.fn(),
    createPost: vi.fn(),
    updatePostById: vi.fn(),
    deletePostById: vi.fn(),
  };

  const filesService: MockedFilesService = {
    upload: vi.fn().mockResolvedValue({ src: '/test', name: 'test' }),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const tagRevalidator = { revalidate: vi.fn().mockResolvedValue(undefined) };
  const postSlugGenerator = new PostSlugGenerator();

  const service = new PostsService({
    postsRepo: postsRepo as never,
    filesService: filesService as never,
    postSlugGenerator,
    tagRevalidator: tagRevalidator as never,
  });

  return { service, postsRepo, filesService, postSlugGenerator, tagRevalidator };
};

const buildFile = (fileName: string, content: string) => {
  const buffer = Buffer.from(content);

  return {
    originalname: fileName,
    buffer,
    size: buffer.byteLength,
  } as Express.Multer.File;
};

describe('PostsService', () => {
  it('returns first page when no cursors or slug provided', async () => {
    const { service, postsRepo } = buildService();
    const page = {
      _meta: { cursorPrevious: null, cursorNext: null },
      rows: [],
    };

    postsRepo.findFirstPosts.mockResolvedValue(page);

    await expect(
      service.getPosts({
        slug: null,
        cursorNext: null,
        cursorPrevious: null,
        pageSize: 10,
      }),
    ).resolves.toBe(page);
  });

  it('returns all posts when getPosts is called with null pageSize', async () => {
    const { service, postsRepo } = buildService();
    const page = {
      _meta: { cursorPrevious: null, cursorNext: null },
      rows: [],
    };

    postsRepo.findAllPosts.mockResolvedValue(page);

    await expect(
      service.getPosts({
        cursorPrevious: null,
        cursorNext: null,
        slug: null,
        pageSize: null,
      }),
    ).resolves.toBe(page);
    expect(postsRepo.findAllPosts).toHaveBeenCalledOnce();
  });

  it('returns matching posts with bounded excerpts or null for non-text matches', async () => {
    const { service, postsRepo } = buildService();
    const matchingPosts = [
      { slug: 'one', text: `${'a'.repeat(50)}\nMUSIC ${'b'.repeat(100)}` },
      { slug: 'two', text: 'Music at the start' },
      { slug: 'music', text: 'Other text' },
      { slug: 'unicode', text: `${'a'.repeat(40)}İ 👨‍👩‍👧‍👦 MUSIC` },
    ];
    postsRepo.searchPosts.mockResolvedValue(matchingPosts);

    await expect(service.searchPosts({ query: 'Music', slugPrefix: '/blog' })).resolves.toEqual([
      { data: matchingPosts[0], preview: `...${'a'.repeat(34)} MUSIC ${'b'.repeat(79)}...` },
      { data: matchingPosts[1], preview: 'Music at the start' },
      { data: matchingPosts[2], preview: null },
      { data: matchingPosts[3], preview: `...${'a'.repeat(31)}İ 👨‍👩‍👧‍👦 MUSIC` },
    ]);
    expect(postsRepo.searchPosts).toHaveBeenCalledWith({ query: 'Music', slugPrefix: '/blog' });
  });

  it('throws 404 when around-post query returns null', async () => {
    const { service, postsRepo } = buildService();

    postsRepo.findPostsAroundPostSlug.mockResolvedValue(null);

    await expect(
      service.getPosts({
        slug: 'missing',
        cursorNext: null,
        cursorPrevious: null,
        pageSize: 10,
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('uses previous and next cursor branches', async () => {
    const { service, postsRepo } = buildService();
    const previousPage = {
      _meta: { cursorPrevious: 500, cursorNext: 300 },
      rows: [],
    };
    const nextPage = {
      _meta: { cursorPrevious: 300, cursorNext: 100 },
      rows: [],
    };

    postsRepo.findPostsByCursorPrevious.mockResolvedValue(previousPage);
    postsRepo.findPostsByCursorNext.mockResolvedValue(nextPage);

    await expect(
      service.getPosts({
        slug: null,
        cursorNext: null,
        cursorPrevious: '500',
        pageSize: 2,
      }),
    ).resolves.toBe(previousPage);

    await expect(
      service.getPosts({
        slug: null,
        cursorNext: '300',
        cursorPrevious: null,
        pageSize: 2,
      }),
    ).resolves.toBe(nextPage);
  });

  it('throws 404 when previous cursor query returns null', async () => {
    const { service, postsRepo } = buildService();

    postsRepo.findPostsByCursorPrevious.mockResolvedValue(null);

    await expect(
      service.getPosts({
        slug: null,
        cursorNext: null,
        cursorPrevious: '500',
        pageSize: 10,
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('throws 404 when next cursor query returns null', async () => {
    const { service, postsRepo } = buildService();

    postsRepo.findPostsByCursorNext.mockResolvedValue(null);

    await expect(
      service.getPosts({
        slug: null,
        cursorNext: '300',
        cursorPrevious: null,
        pageSize: 10,
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('createPost uses server-detected extensions in generated attachment keys', async () => {
    const { service, postsRepo, filesService, tagRevalidator } = buildService();

    const files = [buildFile('untrusted.exe', 'A'), buildFile('also-untrusted.exe', 'B')];
    const [fileA, fileB] = files;
    if (!fileA || !fileB) {
      throw new Error('Expected test files to exist');
    }
    vi.mocked(fileTypeFromBuffer).mockResolvedValue({ ext: 'mp3', mime: 'audio/mpeg' });
    const attachmentA = { src: '/uploads/a.mp3', name: 'uuid1.mp3' };
    const attachmentB = { src: '/uploads/b.mp3', name: 'uuid2.mp3' };

    filesService.upload.mockResolvedValueOnce(attachmentA).mockResolvedValueOnce(attachmentB);

    postsRepo.createPost.mockResolvedValue({ id: 'created' });

    await service.createPost({ text: 'post', files });

    expect(tagRevalidator.revalidate).toHaveBeenCalledExactlyOnceWith('posts');
    expect(filesService.upload).toHaveBeenNthCalledWith(1, {
      key: expect.stringMatching(/^[a-f0-9-]+\.mp3$/) as never,
      buffer: fileA.buffer,
    });
    expect(filesService.upload).toHaveBeenNthCalledWith(2, {
      key: expect.stringMatching(/^[a-f0-9-]+\.mp3$/) as never,
      buffer: fileB.buffer,
    });
    expect(postsRepo.createPost).toHaveBeenCalledWith({
      slug: expect.any(String) as never,
      text: 'post',
      attachments: [attachmentA, attachmentB],
    });
  });

  it('passes post text and existing slugs to generator and saves generated slug', async () => {
    const { service, postsRepo, postSlugGenerator, tagRevalidator } = buildService();
    const generateSpy = vi.spyOn(postSlugGenerator, 'generate').mockReturnValue('generated-slug');
    const existingPosts = [{ slug: 'already-exists' }];
    postsRepo.findAllPosts.mockResolvedValue({ rows: existingPosts });

    await service.createPost({ text: 'new post text', files: [] });

    expect(tagRevalidator.revalidate).toHaveBeenCalledExactlyOnceWith('posts');
    expect(generateSpy).toHaveBeenCalledWith({
      text: 'new post text',
      currentDate: expect.any(Date) as never,
      existingSlugs: ['already-exists'],
    });
    expect(postsRepo.createPost).toHaveBeenCalledWith({
      slug: 'generated-slug',
      text: 'new post text',
      attachments: [],
    });
  });

  it('rejects combined new file sizes above the limit before create uploads', async () => {
    const { service, filesService } = buildService();

    await expect(
      service.createPost({
        text: 'post',
        files: [
          { ...buildFile('large.bin', 'A'), size: PostsService.MAX_POST_ATTACHMENTS_SIZE_BYTES },
          { ...buildFile('extra.bin', 'B'), size: 1 },
        ],
      }),
    ).rejects.toMatchObject({ statusCode: 413 });

    expect(filesService.upload).not.toHaveBeenCalled();
  });

  it('updatePostById uploads null slots, keeps existing, deletes removed, updates repo', async () => {
    const { service, postsRepo, filesService, tagRevalidator } = buildService();

    const oldKeep = { src: '/uploads/keep.mp3', name: 'keep.mp3', size: 1 };
    const oldDrop = { src: '/uploads/drop.mp3', name: 'drop.mp3', size: 1 };
    const newAttachment = { src: '/uploads/new.mp3', name: 'new.mp3' };
    const updatedPost = { id: 'updated' };
    postsRepo.findPostById.mockResolvedValue({ attachments: [oldKeep, oldDrop] });
    filesService.upload.mockResolvedValue(newAttachment);
    postsRepo.updatePostById.mockResolvedValue(updatedPost);

    const attachmentsInput = [oldKeep.name, null];

    await expect(
      service.updatePostById({
        id: 'post-1',
        text: 'updated text',
        attachmentsIds: attachmentsInput,
        files: [buildFile('new.mp3', 'N')],
      }),
    ).resolves.toBe(updatedPost);

    expect(tagRevalidator.revalidate).toHaveBeenCalledExactlyOnceWith('posts');
    expect(filesService.upload).toHaveBeenCalledWith({
      key: expect.stringMatching(/^[a-f0-9-]+\.mp3$/) as never,
      buffer: Buffer.from('N'),
    });
    expect(filesService.delete).toHaveBeenCalledWith({ key: 'drop.mp3' });
    expect(postsRepo.updatePostById).toHaveBeenCalledWith({
      id: 'post-1',
      text: 'updated text',
      attachments: [oldKeep, newAttachment],
    });
  });

  it('rejects update when retained and newly uploaded files exceed the combined limit', async () => {
    const { service, postsRepo, filesService } = buildService();
    const retainedAttachment = {
      src: '/uploads/keep.mp3',
      name: 'keep.mp3',
      size: PostsService.MAX_POST_ATTACHMENTS_SIZE_BYTES - 1,
    };
    postsRepo.findPostById.mockResolvedValue({ attachments: [retainedAttachment] });

    await expect(
      service.updatePostById({
        id: 'post-1',
        text: 'updated text',
        attachmentsIds: [retainedAttachment.name],
        files: [{ ...buildFile('new.mp3', 'N'), size: 2 }],
      }),
    ).rejects.toMatchObject({ statusCode: 413 });

    expect(filesService.upload).not.toHaveBeenCalled();
    expect(postsRepo.updatePostById).not.toHaveBeenCalled();
  });

  it('createPost cleans up uploaded files if repo creation fails', async () => {
    const { service, postsRepo, filesService } = buildService();

    const files = [buildFile('a.mp3', 'A')];
    const uploadedAttachment = { src: '/uploads/a.mp3', name: 'uploaded-a.mp3' };

    filesService.upload.mockResolvedValue(uploadedAttachment);
    postsRepo.createPost.mockRejectedValue(new Error('db write error'));

    await expect(service.createPost({ text: 'post', files })).rejects.toThrow('db write error');

    expect(filesService.delete).toHaveBeenCalledWith({ key: 'uploaded-a.mp3' });
  });

  it('updatePostById cleans up newly uploaded files if repo update fails', async () => {
    const { service, postsRepo, filesService } = buildService();

    postsRepo.findPostById.mockResolvedValue({ attachments: [] });
    const newAttachment = { src: '/uploads/new.mp3', name: 'uploaded-new.mp3' };
    filesService.upload.mockResolvedValue(newAttachment);
    postsRepo.updatePostById.mockRejectedValue(new Error('db update error'));

    await expect(
      service.updatePostById({
        id: 'post-1',
        text: 'updated text',
        attachmentsIds: [null],
        files: [buildFile('new.mp3', 'N')],
      }),
    ).rejects.toThrow('db update error');

    expect(filesService.delete).toHaveBeenCalledWith({ key: 'uploaded-new.mp3' });
  });

  it('deletePostById deletes all attached files and returns deleted post', async () => {
    const { service, postsRepo, filesService, tagRevalidator } = buildService();

    const deletedPost = {
      _meta: { id: '1', createdAt: 1, updatedAt: 1 },
      text: 'x',
      attachments: [
        { name: 'a.mp3', src: '/uploads/a.mp3' },
        { name: 'b.mp3', src: '/uploads/b.mp3' },
      ],
    };

    postsRepo.deletePostById.mockResolvedValue(deletedPost);
    filesService.delete.mockResolvedValue(undefined);

    await expect(service.deletePostById({ id: '1' })).resolves.toBe(deletedPost);

    expect(tagRevalidator.revalidate).toHaveBeenCalledExactlyOnceWith('posts');
    expect(filesService.delete).toHaveBeenNthCalledWith(1, { key: 'a.mp3' });
    expect(filesService.delete).toHaveBeenNthCalledWith(2, { key: 'b.mp3' });
  });

  it('createPost propagates upload error and does not write post', async () => {
    const { service, postsRepo, filesService } = buildService();

    filesService.upload.mockRejectedValue(new Error('upload failed'));

    await expect(
      service.createPost({
        text: 'post',
        files: [buildFile('a.mp3', 'A')],
      }),
    ).rejects.toThrow('upload failed');

    expect(postsRepo.createPost).not.toHaveBeenCalled();
  });

  it('updatePostById propagates upload error', async () => {
    const { service, postsRepo, filesService } = buildService();

    postsRepo.findPostById.mockResolvedValue({ attachments: [] });
    filesService.upload.mockRejectedValue(new Error('upload failed'));

    await expect(
      service.updatePostById({
        id: 'post-1',
        text: 'updated',
        attachmentsIds: [null],
        files: [buildFile('new.mp3', 'N')],
      }),
    ).rejects.toThrow('upload failed');

    expect(postsRepo.updatePostById).not.toHaveBeenCalled();
  });
});

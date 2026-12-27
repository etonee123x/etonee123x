import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FILE_TYPES, ITEM_TYPES } from '@/shared/domain/file-types/file-types.domain';
import { AppError } from '@/shared/errors/app.error';
import { FilesLocation } from '@/infrastructure/files/locations/files-location';
import { FolderDataService } from '@/modules/folder-data/services/folder-data.service';

const buildStoredFile = (fileName: string) => {
  return {
    name: fileName,
    extension: path.extname(fileName).slice(1) || null,
    itemType: ITEM_TYPES.FILE,
    _meta: {
      createdAt: 1,
      updatedAt: 1,
    },
    src: `/mock/${fileName}`,
    fileType: FILE_TYPES.UNKNOWN,
  };
};

describe('FolderDataService', () => {
  const temporaryDirectories: Array<string> = [];

  afterEach(async () => {
    await Promise.all(
      temporaryDirectories.map(async (directory) => {
        await fs.rm(directory, { recursive: true, force: true });
      }),
    );
    temporaryDirectories.length = 0;
  });

  it('throws 404 for unknown path', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const filesService = {
      getStoredFile: vi.fn(),
    };

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    await expect(service.getFolderData({ pathAsRelativeUrl: 'missing' })).rejects.toBeInstanceOf(AppError);
  });

  it('returns folders and files for directory path and ignores .git', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const albumDirectory = path.join(rootDirectory, 'album');
    await fs.mkdir(path.join(albumDirectory, 'nested'), { recursive: true });
    await fs.mkdir(path.join(albumDirectory, '.git'), { recursive: true });
    await fs.writeFile(path.join(albumDirectory, 'song.mp3'), Buffer.from('song'));

    // FolderDataService consumes cache-aware inspection rather than raw inspector output.
    const filesService = {
      getFileInspection: vi.fn(async (parameters: { key: string }) => {
        return buildStoredFile(path.basename(parameters.key));
      }),
    };

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    const result = await service.getFolderData({ pathAsRelativeUrl: 'album' });

    expect(result.file).toBeNull();
    expect(result.pathDirectory).toBe('album');
    expect(
      result.folders.map((folder) => {
        return folder.name;
      }),
    ).toEqual(['nested']);
    expect(
      result.files.map((file) => {
        return file.name;
      }),
    ).toEqual(['song.mp3']);
    expect(filesService.getFileInspection).toHaveBeenCalledWith({
      key: 'album/song.mp3',
    });
  });

  it('encodes URL paths while preserving filesystem inspection keys', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const folderName = 'Дни Недели';
    const fileName = 'image.png';
    await fs.mkdir(path.join(rootDirectory, folderName), { recursive: true });
    await fs.writeFile(path.join(rootDirectory, folderName, fileName), Buffer.from('image'));

    const filesService = {
      getFileInspection: vi.fn(async (parameters: { key: string }) => {
        return buildStoredFile(path.basename(parameters.key));
      }),
    };

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    const result = await service.getFolderData({ pathAsRelativeUrl: '/' });

    expect(result.folders[0]?.path).toBe('/%D0%94%D0%BD%D0%B8%20%D0%9D%D0%B5%D0%B4%D0%B5%D0%BB%D0%B8');
    expect(filesService.getFileInspection).not.toHaveBeenCalled();
  });

  it('returns file info when requested path is a file', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const albumDirectory = path.join(rootDirectory, 'album');
    await fs.mkdir(albumDirectory, { recursive: true });
    await fs.writeFile(path.join(albumDirectory, 'song.mp3'), Buffer.from('song'));

    // Keep mock aligned with FilesService's public inspection method.
    const filesService = {
      getFileInspection: vi.fn(async (parameters: { key: string }) => {
        return buildStoredFile(path.basename(parameters.key));
      }),
    };

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    const result = await service.getFolderData({ pathAsRelativeUrl: 'album/song.mp3' });

    expect(result.file).not.toBeNull();
    expect(result.file?.path).toBe('album/song.mp3');
    expect(result.pathDirectory).toBe('album');
    expect(filesService.getFileInspection).toHaveBeenNthCalledWith(1, { key: 'album/song.mp3' });
  });

  it('rejects path traversal attempts with 400', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: {} as never,
    });

    await expect(service.getFolderData({ pathAsRelativeUrl: '../etc/passwd' })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('getAllFilePaths returns nested file and folder paths with timestamps and ignores .git', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const albumDirectory = path.join(rootDirectory, 'album');
    await fs.mkdir(path.join(albumDirectory, '.git'), { recursive: true });
    await fs.writeFile(path.join(rootDirectory, 'root.mp3'), Buffer.from('root'));
    await fs.writeFile(path.join(albumDirectory, 'song.mp3'), Buffer.from('song'));
    await fs.writeFile(path.join(albumDirectory, '.git', 'HEAD'), Buffer.from('ref'));

    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: {} as never,
    });

    const result = await service.getAllFilePaths();

    expect(
      result.map((item) => {
        return item.path;
      }),
    ).toEqual(expect.arrayContaining(['/root.mp3', '/album', '/album/song.mp3']));
    expect(result).toHaveLength(3);
    for (const item of result) {
      expect(typeof item.createdAt).toBe('number');
      expect(typeof item.updatedAt).toBe('number');
    }
  });

  it('searches matching nested files and folders while ignoring .git', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-search-'));
    temporaryDirectories.push(rootDirectory);
    await fs.mkdir(path.join(rootDirectory, 'music-album', '.git'), { recursive: true });
    await fs.writeFile(path.join(rootDirectory, 'music-album', 'song.mp3'), Buffer.from('song'));
    await fs.writeFile(path.join(rootDirectory, 'music-album', '.git', 'hidden.mp3'), Buffer.from('hidden'));

    const filesService = {
      getFileInspection: vi.fn(async (parameters: { key: string }) => {
        return buildStoredFile(path.basename(parameters.key));
      }),
    };
    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    const results = await service.searchContent({ query: 'music', slugPrefix: '/explorer' });

    expect(
      results.map((item) => {
        return `${item.itemType}:${item.name}`;
      }),
    ).toEqual(['FOLDER:music-album', 'FILE:song.mp3']);
    expect(filesService.getFileInspection).toHaveBeenCalledOnce();

    const prefixed = await service.searchContent({ query: 'explorer/music-album/so', slugPrefix: '/explorer' });
    expect(
      prefixed.map((item) => {
        return item.name;
      }),
    ).toEqual(['song.mp3']);
    const allPrefixed = await service.searchContent({ query: '/explorer', slugPrefix: '/explorer' });
    expect(
      allPrefixed.map((item) => {
        return item.name;
      }),
    ).toEqual(['music-album', 'song.mp3']);
    await expect(service.searchContent({ query: '/explorer', slugPrefix: '/other' })).resolves.toEqual([]);
  });

  it('finds the folder containing the newest file without comparing directory mtime', async () => {
    const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'folder-data-'));
    temporaryDirectories.push(rootDirectory);

    const musicDirectory = path.join(rootDirectory, 'music');
    await fs.mkdir(musicDirectory);
    await fs.writeFile(path.join(rootDirectory, 'old.txt'), Buffer.from('old'));
    await fs.writeFile(path.join(musicDirectory, 'new.mp3'), Buffer.from('new'));
    await fs.utimes(path.join(rootDirectory, 'old.txt'), 1, 10);
    await fs.utimes(path.join(musicDirectory, 'new.mp3'), 1, 20);

    const filesService = {
      getFileInspection: vi.fn(async (parameters: { key: string }) => {
        return buildStoredFile(path.basename(parameters.key));
      }),
    };
    const service = new FolderDataService({
      filesLocation: new FilesLocation({ fs: rootDirectory, src: '/content' }),
      filesService: filesService as never,
    });

    const result = await service.getNewestFolderData();

    expect(result.pathDirectory).toBe('/music');
    expect(
      result.files.map((file) => {
        return file.name;
      }),
    ).toEqual(['new.mp3']);
  });
});

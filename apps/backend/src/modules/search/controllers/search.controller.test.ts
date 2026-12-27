import Express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '@/middlewares/error-handler.middleware';
import { SearchController } from '@/modules/search/controllers/search.controller';
import { SearchService } from '@/modules/search/services/search.service';
import { PostsService } from '@/modules/posts/services/posts.service';
import { PostsFsDatabaseRepo } from '@/modules/posts/repos/posts-fs-database.repo';

const buildApp = (searchService: unknown) => {
  const app = Express();
  const controller = new SearchController({ searchService: searchService as never });

  app.use(controller.router);
  app.use(errorHandler);

  return app;
};

describe('SearchController', () => {
  it('rejects empty queries and invalid pagination', async () => {
    const search = vi.fn();
    const app = buildApp({ search });
    const modules = JSON.stringify({ blog: { slugPrefix: '/blog' } });

    await request(app).get('/search').expect(400);
    await request(app).get('/search?q=%20%20').expect(400);
    await request(app).get('/search').query({ q: 'music', modules, limit: 101 }).expect(400);
    await request(app).get('/search').query({ q: 'music', modules, offset: -1 }).expect(400);

    expect(search).not.toHaveBeenCalled();
  });

  it('passes query and pagination defaults to the search service', async () => {
    const payload = { total: 0, results: [] };
    const search = vi.fn(async () => {
      return payload;
    });
    const app = buildApp({ search });
    const modules = { blog: { slugPrefix: '/blog' } };

    const response = await request(app)
      .get('/search')
      .query({ q: ' music ', modules: JSON.stringify(modules) })
      .expect(200);

    expect(search).toHaveBeenCalledWith({ query: 'music', limit: 20, offset: 0, modules });
    expect(response.body).toEqual(payload);
  });

  it('passes module configuration and rejects invalid configurations', async () => {
    const search = vi.fn().mockResolvedValue({ total: 0, results: [] });
    const app = buildApp({ search });
    const modules = { blog: { slugPrefix: '/blog' }, explorer: { slugPrefix: '/explorer' } };

    await request(app)
      .get('/search')
      .query({ q: '/blog', modules: JSON.stringify(modules) })
      .expect(200);
    expect(search).toHaveBeenCalledWith({ query: '/blog', limit: 20, offset: 0, modules });

    for (const valid of [{ blog: modules.blog }, { explorer: modules.explorer }]) {
      await request(app)
        .get('/search')
        .query({ q: 'blog', modules: JSON.stringify(valid) })
        .expect(200);
      expect(search).toHaveBeenLastCalledWith({ query: 'blog', limit: 20, offset: 0, modules: valid });
    }

    for (const invalid of [
      '{',
      '{}',
      '[]',
      JSON.stringify({ content: modules.explorer }),
      JSON.stringify({ ...modules, blog: { slugPrefix: '/blog/' } }),
      JSON.stringify({ explorer: null }),
    ]) {
      await request(app).get('/search').query({ q: 'blog', modules: invalid }).expect(400);
    }
    await request(app).get('/search').query({ q: 'blog' }).expect(400);
    expect(search).toHaveBeenCalledTimes(3);
  });

  it('finds posts by the configured full path through the search endpoint', async () => {
    const post = { _meta: { id: '1', createdAt: 1, updatedAt: 1 }, slug: 'music', text: 'Other text', attachments: [] };
    const postsRepo = new PostsFsDatabaseRepo({ fsDatabaseFile: { read: vi.fn().mockResolvedValue([post]) } as never });
    const postsService = new PostsService({
      postsRepo,
      filesService: {} as never,
      postSlugGenerator: {} as never,
      tagRevalidator: {} as never,
    });
    const folderDataService = { searchContent: vi.fn().mockResolvedValue([]) };
    const service = new SearchService({ postsService, folderDataService: folderDataService as never });
    const modules = { blog: { slugPrefix: '/blog' }, explorer: { slugPrefix: '/explorer' } };

    const response = await request(buildApp(service))
      .get('/search')
      .query({ q: '/BLOG/mus', modules: JSON.stringify(modules) })
      .expect(200);

    expect(response.body).toEqual({ total: 1, results: [{ kind: 'POST', data: post, preview: null }] });
  });
});

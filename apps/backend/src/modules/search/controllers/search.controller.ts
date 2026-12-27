import type { RequestHandler } from 'express';
import { query } from 'express-validator';
import { requestToUrl } from '@/utils/request-to-url';
import { validateRequest } from '@/middlewares/validate-request.middleware';
import { Controller } from '@/shared/controller';
import type { components } from '@/types/openapi';
import { AppError } from '@/shared/errors/app.error';
import { SearchService } from '../services/search.service';

const searchValidationRules = [
  query('q').isString().trim().notEmpty().withMessage('q must be a non-empty string'),
  query('modules').isString().isLength({ max: 1024 }).withMessage('modules must be a JSON string'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be an integer between 1 and 100'),
  query('offset').optional().isInt({ min: 0 }).withMessage('offset must be a non-negative integer'),
  validateRequest,
];

export class SearchController extends Controller {
  /**
   * Validates the route prefix shared by search module configurations.
   */
  private static isModuleConfig(value: unknown): value is { slugPrefix: components['schemas']['SearchSlugPrefix'] } {
    return (
      typeof value === 'object' &&
      value !== null &&
      Object.keys(value).length === 1 &&
      'slugPrefix' in value &&
      typeof value.slugPrefix === 'string' &&
      value.slugPrefix.length <= 128 &&
      /^\/(?:[^/?#]+\/)*[^/?#]+$/u.test(value.slugPrefix)
    );
  }

  /**
   * Requires at least one valid module in the JSON search configuration.
   */
  private static parseSearchModules(value: string): components['schemas']['SearchModules'] {
    let modules: unknown;
    try {
      modules = JSON.parse(value);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new AppError(400, 'Invalid search modules');
      }
      throw error;
    }

    if (
      typeof modules !== 'object' ||
      modules === null ||
      Array.isArray(modules) ||
      Object.keys(modules).length === 0 ||
      Object.keys(modules).some((key) => {
        return key !== 'blog' && key !== 'explorer';
      })
    ) {
      throw new AppError(400, 'Invalid search modules');
    }

    const blog = 'blog' in modules ? modules.blog : undefined;
    const explorer = 'explorer' in modules ? modules.explorer : undefined;
    if (
      (blog !== undefined && !this.isModuleConfig(blog)) ||
      (explorer !== undefined && !this.isModuleConfig(explorer))
    ) {
      throw new AppError(400, 'Invalid search modules');
    }

    return { ...(blog && { blog }), ...(explorer && { explorer }) };
  }

  private readonly searchService: SearchService;

  private search: RequestHandler<Record<string, never>, components['schemas']['SearchResponse']> = async (
    request,
    response,
  ) => {
    const url = requestToUrl(request);
    const queryText = url.searchParams.get('q')?.trim() ?? '';
    const limit = Number(url.searchParams.get('limit') ?? 20);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const modulesText = url.searchParams.get('modules');
    if (modulesText === null) {
      throw new AppError(400, 'Search modules are required');
    }
    const modules = SearchController.parseSearchModules(modulesText);

    return response.send(await this.searchService.search({ query: queryText, limit, offset, modules }));
  };

  /**
   * Registers the public content search endpoint.
   */
  constructor(parameters: { searchService: SearchService }) {
    super();
    this.searchService = parameters.searchService;

    this.router.get('/search', ...searchValidationRules, this.search);
  }
}

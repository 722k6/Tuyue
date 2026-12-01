import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { AI_RECOMMEND_LIMITS, CAR_LIMITS, type AiRecommendRequest } from '@tuyue/contracts';
import { carRepository } from '../car-repository.js';
import { recommendService } from './recommend.service.js';

function invalid(message: string): never {
  throw new BadRequestException({ code: 'INVALID_AI_REQUEST', message });
}

function readBudget(raw: unknown, label: string): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'number' || !Number.isInteger(raw)) {
    invalid(`${label}必须是整数（单位：分）`);
  }
  if (raw < 0 || raw > CAR_LIMITS.priceCents.max) {
    invalid(`${label}需在 0-${CAR_LIMITS.priceCents.max} 之间`);
  }
  return raw;
}

/** 入参在控制器入口一次性收窄，provider 层不再处理非法输入。 */
export function parseAiRecommendRequest(raw: unknown): AiRecommendRequest {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    invalid('请求体必须是 JSON 对象');
  }
  const body = raw as Record<string, unknown>;
  if (typeof body.query !== 'string') invalid('请描述你的购车需求');
  const query = body.query.trim();
  const { min, max } = AI_RECOMMEND_LIMITS.query;
  if (query.length < min) invalid('请描述你的购车需求');
  if (query.length > max) invalid(`需求描述最长 ${max} 个字符`);

  const budgetMinCents = readBudget(body.budgetMinCents, '预算下限');
  const budgetMaxCents = readBudget(body.budgetMaxCents, '预算上限');
  if (
    budgetMinCents !== undefined &&
    budgetMaxCents !== undefined &&
    budgetMinCents > budgetMaxCents
  ) {
    invalid('预算下限不能高于上限');
  }

  return {
    query,
    ...(budgetMinCents !== undefined ? { budgetMinCents } : {}),
    ...(budgetMaxCents !== undefined ? { budgetMaxCents } : {}),
  };
}

/**
 * 访客标识沿用对比栏的约定（US-CMP-01），可放在请求头、查询参数或请求体。
 * PRD 要求 AI 接口鉴权，未携带标识直接 401，避免匿名刷接口。
 */
function readVisitorId(
  header: string | undefined,
  queryId: string | undefined,
  raw: unknown,
): string | undefined {
  const fromHeader = header?.trim();
  if (fromHeader) return fromHeader;
  const fromQuery = queryId?.trim();
  if (fromQuery) return fromQuery;
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    const value = (raw as Record<string, unknown>).visitorId;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

@Controller('v1/ai')
export class AiRecommendController {
  @Post('recommend')
  @HttpCode(200)
  recommend(
    @Body() body: unknown,
    @Headers('x-visitor-id') visitorHeader?: string,
    @Query('visitorId') visitorQuery?: string,
  ) {
    if (!readVisitorId(visitorHeader, visitorQuery, body)) {
      throw new UnauthorizedException({
        code: 'VISITOR_LOGIN_REQUIRED',
        message: '请先登录或提供访客标识',
      });
    }
    return recommendService.recommend(
      parseAiRecommendRequest(body),
      carRepository.listPublishedDetails(),
    );
  }
}

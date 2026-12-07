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
import {
  AI_FOLLOWUP_LIMITS,
  AiConversationRole,
  type AiConversationTurn,
  type AiFollowupRequest,
  type AiFollowupResponse,
} from '@tuyue/contracts';
import { randomUUID } from 'node:crypto';
import { carRepository } from '../car-repository.js';
import { recommendService } from './recommend.service.js';

function invalid(message: string): never {
  throw new BadRequestException({ code: 'INVALID_AI_FOLLOWUP', message });
}

function parseTurn(raw: unknown): AiConversationTurn | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const role = value.role;
  const content = typeof value.content === 'string' ? value.content.trim() : '';
  if (!Object.values(AiConversationRole).includes(role as AiConversationRole) || !content) {
    return null;
  }
  return { role: role as AiConversationRole, content };
}

/** 控制器入口统一收窄，历史只保留最近 5 轮，避免请求无限增长。 */
export function parseAiFollowupRequest(raw: unknown): AiFollowupRequest {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid('请求体必须是 JSON 对象');
  const body = raw as Record<string, unknown>;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const { min, max } = AI_FOLLOWUP_LIMITS.message;
  if (message.length < min) invalid('请输入追问内容');
  if (message.length > max) invalid(`追问最长 ${max} 个字符`);

  const history = (Array.isArray(body.history) ? body.history : [])
    .map(parseTurn)
    .filter((item): item is AiConversationTurn => item !== null)
    .slice(-AI_FOLLOWUP_LIMITS.historyMessages);
  const conversationId =
    typeof body.conversationId === 'string' && body.conversationId.trim()
      ? body.conversationId.trim()
      : undefined;
  return { message, history, ...(conversationId ? { conversationId } : {}) };
}

/** 角色标签保留上下文顺序，规则降级与 Claude provider 共用同一条查询。 */
export function buildFollowupQuery(request: AiFollowupRequest): string {
  const context = request.history.map(
    (turn) => `${turn.role === AiConversationRole.USER ? '用户' : '助手'}：${turn.content}`,
  );
  return [...context, `用户追问：${request.message}`].join('\n');
}

function readVisitorId(
  header: string | undefined,
  queryId: string | undefined,
  raw: unknown,
): string | undefined {
  if (header?.trim()) return header.trim();
  if (queryId?.trim()) return queryId.trim();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const value = (raw as Record<string, unknown>).visitorId;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

@Controller('v1/ai')
export class AiFollowupController {
  @Post('followup')
  @HttpCode(200)
  async followup(
    @Body() body: unknown,
    @Headers('x-visitor-id') visitorHeader?: string,
    @Query('visitorId') visitorQuery?: string,
  ): Promise<AiFollowupResponse> {
    if (!readVisitorId(visitorHeader, visitorQuery, body)) {
      throw new UnauthorizedException({
        code: 'VISITOR_LOGIN_REQUIRED',
        message: '请先登录或提供访客标识',
      });
    }
    const request = parseAiFollowupRequest(body);
    const result = await recommendService.recommend(
      { query: buildFollowupQuery(request) },
      carRepository.listPublishedDetails(),
    );
    return {
      ...result,
      conversationId: request.conversationId ?? `conversation-${randomUUID()}`,
    };
  }
}

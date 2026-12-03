import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import type { DashboardMetrics } from '@tuyue/contracts';
import { buildDashboardMetrics, parseDashboardRange } from './dashboard-service.js';

interface TrackEventInput {
  name?: string;
  properties?: Record<string, string | number | boolean | null>;
}

@Controller('v1/analytics')
export class AnalyticsController {
  @Get('dashboard')
  @ApiQuery({
    name: 'range',
    required: false,
    enum: ['7d', '30d', '90d'],
    description: '统计区间，默认近 7 天',
  })
  getDashboard(@Query('range') range?: string): DashboardMetrics {
    return buildDashboardMetrics(parseDashboardRange(range));
  }

  @Post('events')
  ingest(@Body() input: TrackEventInput): { accepted: true } {
    if (!input?.name) {
      throw new BadRequestException({ code: 'INVALID_EVENT', message: '事件名不能为空' });
    }
    return { accepted: true };
  }
}

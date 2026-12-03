import { BadRequestException, Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import type { ActivityDto, DashboardMetrics } from '@tuyue/contracts';
import { mockDashboardMetrics, mockDealers } from '@tuyue/test-utils';
import { ActivityStore } from './activities/activity-store.js';
import { carRepository } from './car-repository.js';
import { parseCarCatalogQuery } from './car-catalog-query.js';

@Controller('health')
export class HealthController {
  @Get()
  getHealth(): { status: 'ok' } {
    return { status: 'ok' };
  }
}

@Controller('v1/cars')
export class CarsController {
  /**
   * 前台列表：只返回已上架车型（US-CAR-13「前台查询强制过滤已上架」）。
   * 过滤放在服务端而不是前端 v-if，否则下架车型的图片和价格仍会随响应体发到浏览器。
   */
  @Get()
  @ApiQuery({ name: 'keyword', required: false, description: '车型名称、别名或参数关键词' })
  @ApiQuery({ name: 'energyType', required: false, enum: ['gasoline', 'hybrid', 'electric'] })
  @ApiQuery({ name: 'bodyStyle', required: false, enum: ['suv', 'sedan', 'mpv'] })
  @ApiQuery({ name: 'minPriceCents', required: false, type: Number, minimum: 0 })
  @ApiQuery({ name: 'maxPriceCents', required: false, type: Number, minimum: 0 })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['price', 'popularity'] })
  @ApiQuery({ name: 'sortDirection', required: false, enum: ['asc', 'desc'] })
  listCars(@Query() rawQuery: Record<string, unknown>) {
    return carRepository.listPublished(parseCarCatalogQuery(rawQuery));
  }

  @Get(':id')
  getCar(@Param('id') id: string) {
    return carRepository.findPublishedDetail(id);
  }
}

@Controller('v1/activities')
export class ActivitiesController {
  constructor(@Inject(ActivityStore) private readonly store: ActivityStore) {}

  /** 前台只返回已发布且未到期的活动，到期的自动下架。 */
  @Get()
  listActivities(): ActivityDto[] {
    return this.store.listPublic();
  }
}

@Controller('v1/dealers')
export class DealersController {
  @Get()
  listDealers() {
    return mockDealers;
  }
}

interface TrackEventInput {
  name?: string;
  properties?: Record<string, string | number | boolean | null>;
}

@Controller('v1/analytics')
export class AnalyticsController {
  @Get('dashboard')
  getDashboard(): DashboardMetrics {
    return mockDashboardMetrics;
  }

  @Post('events')
  ingest(@Body() input: TrackEventInput): { accepted: true } {
    if (!input?.name) {
      throw new BadRequestException({ code: 'INVALID_EVENT', message: '事件名不能为空' });
    }
    return { accepted: true };
  }
}

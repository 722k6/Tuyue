import { Controller, Get, Inject, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import type { ActivityDto, HomeBanner } from '@tuyue/contracts';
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

  @Get('banners')
  listBanners(): HomeBanner[] {
    return this.store.listHomeBanners();
  }

  /**
   * 前台活动详情（US-ACT-01）。
   *
   * 与列表刻意不同：已结束的活动照样返回，因为访客常从分享链接或搜索进来，
   * 该看到「活动已结束」而不是一个 404；报名入口由前端按时间隐藏。
   * 未发布和不存在都收敛成 404，避免草稿内容通过猜 id 提前泄露。
   * 注意必须排在 `banners` 之后，否则会被 `:id` 抢先匹配。
   */
  @Get(':id')
  getActivity(@Param('id') id: string): ActivityDto {
    const activity = this.store.find(id);
    if (!activity || !activity.published) {
      throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '活动不存在' });
    }
    return activity;
  }
}

/*
 * 经销商（US-DLR-01）与数据看板（US-ADM-50）已各自独立成控制器：
 * 前者有了筛选与下拉选项，后者有了区间聚合，继续塞在这个文件里会让
 * 「哪个故事改了哪段」在 review 时看不出来。见 dealers/ 与 analytics/。
 */

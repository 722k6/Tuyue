import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { AiFollowupController } from './ai/ai-followup.js';
import { AiRecommendController } from './ai/ai-recommend.controller.js';
import { AnalyticsController } from './analytics/analytics.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { CarStore } from './cars/car-store.js';
import { CarsAdminController } from './cars/cars-admin.controller.js';
import { AdminCarsController } from './car-status.controller.js';
import { CarReviewController } from './car-review.controller.js';
import { CompareController } from './compare.controller.js';
import { ActivityStore } from './activities/activity-store.js';
import { ActivitiesAdminController } from './activities/activities-admin.controller.js';
import { AdminConfigController, PublicConfigController } from './admin-config.controller.js';
import { AdminDealersController } from './admin-dealers.controller.js';
import { ConfigStore } from './config-store.js';
import { DealerStore } from './dealer-store.js';
import { RequestIdMiddleware } from './common.js';
import { ActivitiesController, CarsController, HealthController } from './controllers.js';
import { DealersController } from './dealers/dealer.controller.js';
import { AdminUsersController } from './auth/admin-users.controller.js';

@Module({
  controllers: [
    HealthController,
    CarsController,
    CarsAdminController,
    AuthController,
    AdminUsersController,
    ActivitiesController,
    DealersController,
    AnalyticsController,
    AdminCarsController,
    CarReviewController,
    CompareController,
    ActivitiesAdminController,
    AiRecommendController,
    AiFollowupController,
    AdminConfigController,
    PublicConfigController,
    AdminDealersController,
  ],
  providers: [CarStore, AuthService, ActivityStore, ConfigStore, DealerStore],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}

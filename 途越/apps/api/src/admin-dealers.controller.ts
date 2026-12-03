import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { validateDealer, type DealerDto, type DealerInput } from '@tuyue/contracts';
import { assertAdminPermission } from './admin-access.js';
import type { AdminPrincipal } from './auth/admin-auth.guard.js';
import { CurrentAdmin } from './auth/current-admin.js';
import { DealerStore, type DealerPage } from './dealer-store.js';

function dealerNotFound(): NotFoundException {
  return new NotFoundException({ code: 'DEALER_NOT_FOUND', message: '门店不存在' });
}

function validateDealerInput(input: DealerInput): void {
  const errors = validateDealer(input);
  if (errors.length > 0) {
    throw new BadRequestException({
      code: 'DEALER_VALIDATION_FAILED',
      message: errors[0]?.message ?? '门店信息校验未通过',
      details: errors,
    });
  }
}

/**
 * 后台门店维护（US-ADM-40）。
 *
 * 门店增删改查、坐标合法性校验、列表分页与关键字搜索。
 * 编辑 / 审核 / 超管均可读写（content:edit 以上），写入需 content:edit 权限。
 */
@Controller('v1/admin/dealers')
export class AdminDealersController {
  constructor(@Inject(DealerStore) private readonly store: DealerStore) {}

  @Get()
  listDealers(
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): DealerPage {
    return this.store.list({
      ...(keyword !== undefined ? { keyword } : {}),
      ...(page !== undefined ? { page } : {}),
      ...(pageSize !== undefined ? { pageSize } : {}),
    });
  }

  @Get(':id')
  getDealer(@Param('id') id: string): DealerDto {
    const dealer = this.store.find(id);
    if (!dealer) throw dealerNotFound();
    return dealer;
  }

  @Post()
  createDealer(@Body() input: DealerInput, @CurrentAdmin() admin: AdminPrincipal): DealerDto {
    assertAdminPermission(admin.role, 'content:edit');
    validateDealerInput(input);
    return this.store.create(input);
  }

  @Put(':id')
  updateDealer(
    @Param('id') id: string,
    @Body() input: DealerInput,
    @CurrentAdmin() admin: AdminPrincipal,
  ): DealerDto {
    assertAdminPermission(admin.role, 'content:edit');
    validateDealerInput(input);
    const dealer = this.store.update(id, input);
    if (!dealer) throw dealerNotFound();
    return dealer;
  }

  @Delete(':id')
  removeDealer(@Param('id') id: string, @CurrentAdmin() admin: AdminPrincipal): { id: string } {
    assertAdminPermission(admin.role, 'content:edit');
    if (!this.store.remove(id)) throw dealerNotFound();
    return { id };
  }
}

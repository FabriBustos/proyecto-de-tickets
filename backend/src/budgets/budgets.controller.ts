import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { BudgetsService } from './budgets.service';
import { UpsertBudgetDto } from './dto/upsert-budget.dto';
import { Role } from '@prisma/client';

@Controller('budgets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.USER)
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  /** GET /budgets?month=2026-05 */
  @Get()
  findByMonth(
    @CurrentUser() user: { id: string },
    @Query('month') month: string,
  ) {
    const m = month || new Date().toISOString().slice(0, 7);
    return this.budgetsService.findByMonth(user.id, m);
  }

  /** POST /budgets — crea o actualiza */
  @Post()
  upsert(
    @CurrentUser() user: { id: string },
    @Body() dto: UpsertBudgetDto,
  ) {
    return this.budgetsService.upsert(user.id, dto);
  }

  /** DELETE /budgets/:id */
  @Delete(':id')
  remove(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.budgetsService.remove(user.id, id);
  }
}

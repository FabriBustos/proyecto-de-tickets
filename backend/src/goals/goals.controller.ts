import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GoalsService } from './goals.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { AddSavingsDto } from './dto/add-savings.dto';
import { Role } from '@prisma/client';

@Controller('goals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.USER)
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  /** GET /goals */
  @Get()
  findAll(@CurrentUser() user: { id: string }) {
    return this.goalsService.findAll(user.id);
  }

  /** POST /goals */
  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateGoalDto) {
    return this.goalsService.create(user.id, dto);
  }

  /** PATCH /goals/:id/savings — agrega monto al progreso */
  @Patch(':id/savings')
  addSavings(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: AddSavingsDto,
  ) {
    return this.goalsService.addSavings(user.id, id, dto);
  }

  /** DELETE /goals/:id */
  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.goalsService.remove(user.id, id);
  }
}

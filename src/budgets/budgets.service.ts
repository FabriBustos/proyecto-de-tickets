import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertBudgetDto } from './dto/upsert-budget.dto';
import { Category } from '@prisma/client';

@Injectable()
export class BudgetsService {
  constructor(private prisma: PrismaService) {}

  /** Devuelve todos los presupuestos del usuario para un mes dado. */
  async findByMonth(userId: string, month: string) {
    return this.prisma.budget.findMany({
      where: { userId, month },
      orderBy: { category: 'asc' },
    });
  }

  /** Crea o actualiza un presupuesto (upsert por userId+category+month). */
  async upsert(userId: string, dto: UpsertBudgetDto) {
    const category = dto.category.toUpperCase() as Category;
    return this.prisma.budget.upsert({
      where: { userId_category_month: { userId, category, month: dto.month } },
      update: { amount: dto.amount },
      create: { userId, category, amount: dto.amount, month: dto.month },
    });
  }

  /** Elimina un presupuesto. */
  async remove(userId: string, id: string) {
    await this.prisma.budget.deleteMany({ where: { id, userId } });
    return { deleted: true };
  }
}

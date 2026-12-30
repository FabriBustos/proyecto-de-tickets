import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { AddSavingsDto } from './dto/add-savings.dto';

@Injectable()
export class GoalsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.savingGoal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateGoalDto) {
    return this.prisma.savingGoal.create({
      data: { userId, title: dto.title, targetAmount: dto.targetAmount, deadline: dto.deadline },
    });
  }

  async addSavings(userId: string, id: string, dto: AddSavingsDto) {
    const goal = await this.prisma.savingGoal.findUnique({ where: { id } });
    if (!goal) throw new NotFoundException('Meta no encontrada.');
    if (goal.userId !== userId) throw new ForbiddenException('No tenés acceso.');
    const newSaved = goal.savedAmount + dto.amount;
    const completed = newSaved >= goal.targetAmount;
    return this.prisma.savingGoal.update({
      where: { id },
      data: { savedAmount: newSaved, completed },
    });
  }

  async remove(userId: string, id: string) {
    const goal = await this.prisma.savingGoal.findUnique({ where: { id } });
    if (!goal) throw new NotFoundException('Meta no encontrada.');
    if (goal.userId !== userId) throw new ForbiddenException('No tenés acceso.');
    await this.prisma.savingGoal.delete({ where: { id } });
    return { deleted: true };
  }
}

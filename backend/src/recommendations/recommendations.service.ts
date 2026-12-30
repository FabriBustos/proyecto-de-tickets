// =============================================================
// Mango · src/recommendations/recommendations.service.ts
// -------------------------------------------------------------
// GET /recommendations?userId=:id  → lista de recomendaciones
//                                    para un cliente (asesor o cliente)
// POST /recommendations            → crear recomendación (solo asesores)
//
// Reglas:
//  • El asesor solo puede recomendar a sus clientes asignados.
//  • El usuario solo puede ver SUS propias recomendaciones.
// =============================================================

import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRecommendationDto } from './dto/create-recommendation.dto';

@Injectable()
export class RecommendationsService {
  constructor(private prisma: PrismaService) {}

  private readonly genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

  private format(r: any) {
    return {
      id:        r.id,
      userId:    r.userId,
      authorId:  r.authorId,
      title:     r.title,
      text:      r.text,
      author:    r.author?.name ?? '',
      createdAt: r.createdAt.toISOString(),
    };
  }

  /**
   * Retorna las recomendaciones de un cliente.
   *  - Usuario: solo puede ver las suyas (userId debe coincidir).
   *  - Asesor: solo puede ver las de sus clientes asignados.
   */
  async findByClient(
    requesterId: string,
    requesterRole: string,
    targetUserId: string,
  ) {
    if (!targetUserId) {
      throw new BadRequestException('Parámetro userId requerido.');
    }

    if (requesterRole === 'user' && requesterId !== targetUserId) {
      throw new ForbiddenException('No podés ver recomendaciones ajenas.');
    }

    if (requesterRole === 'advisor') {
      const assignment = await this.prisma.advisorAssignment.findFirst({
        where: { advisorId: requesterId, clientId: targetUserId },
      });
      if (!assignment) throw new ForbiddenException('Ese cliente no está asignado a vos.');
    }

    const recs = await this.prisma.recommendation.findMany({
      where: { userId: targetUserId },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return recs.map(this.format);
  }

  /**
   * Crea una recomendación. Solo asesores.
   * El cliente debe estar asignado al asesor.
   */
  async create(advisorId: string, dto: CreateRecommendationDto) {
    const assignment = await this.prisma.advisorAssignment.findFirst({
      where: { advisorId, clientId: dto.userId },
    });
    if (!assignment) {
      throw new ForbiddenException('Solo podés recomendar a clientes que tenés asignados.');
    }

    const rec = await this.prisma.recommendation.create({
      data: {
        userId:   dto.userId,
        authorId: advisorId,
        title:    dto.title.trim(),
        text:     dto.text.trim(),
      },
      include: { author: { select: { name: true } } },
    });

    return this.format(rec);
  }

  /**
   * Genera una recomendación financiera personalizada usando Gemini.
   * Analiza los gastos del cliente y devuelve título + texto.
   */
  async generateAiRecommendation(advisorId: string, clientId: string): Promise<{ title: string; text: string }> {
    // Obtener gastos del cliente (últimos 3 meses)
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const threeMonthsAgoStr = threeMonthsAgo.toISOString().slice(0, 10);

    const expenses = await this.prisma.expense.findMany({
      where: { userId: clientId, date: { gte: threeMonthsAgoStr } },
      orderBy: { date: 'desc' },
      take: 50,
    });

    if (!expenses.length) {
      return {
        title: 'Sin datos suficientes',
        text: 'El cliente no tiene gastos registrados en los últimos 3 meses para generar una recomendación.',
      };
    }

    // Calcular resumen por categoría
    const byCat: Record<string, number> = {};
    let total = 0;
    expenses.forEach((e) => {
      byCat[e.category] = (byCat[e.category] || 0) + e.amount;
      total += e.amount;
    });

    const catSummary = Object.entries(byCat)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amt]) => `${cat}: $${amt.toLocaleString('es-AR')} (${Math.round((amt / total) * 100)}%)`)
      .join(', ');

    const avgMonthly = Math.round(total / 3);

    const prompt = `Sos un asesor financiero experto en finanzas personales para Argentina.

Un cliente tiene los siguientes gastos de los últimos 3 meses:
- Total gastado: $${total.toLocaleString('es-AR')} ARS
- Promedio mensual: $${avgMonthly.toLocaleString('es-AR')} ARS
- Distribución por categoría: ${catSummary}
- Cantidad de gastos: ${expenses.length}

Generá UNA recomendación financiera personalizada y concreta para este cliente.
Respondé ÚNICAMENTE con un JSON con este formato exacto, sin texto adicional ni markdown:
{
  "title": "título corto de la recomendación (máximo 8 palabras)",
  "text": "recomendación detallada de 2-3 oraciones, específica y accionable para el contexto argentino"
}`;

    try {
      const model = this.genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' });
      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/```json|```/gi, '').trim();
      const parsed = JSON.parse(raw);
      return {
        title: parsed.title || 'Recomendación IA',
        text:  parsed.text  || raw,
      };
    } catch (err) {
      return {
        title: 'Revisá tus gastos',
        text:  `Tus 3 categorías principales son: ${Object.keys(byCat).slice(0, 3).join(', ')}. Te recomendamos revisar los gastos en estas áreas para optimizar tu presupuesto mensual.`,
      };
    }
  }
}

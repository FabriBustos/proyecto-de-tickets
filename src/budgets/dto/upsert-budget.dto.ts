import { IsString, IsInt, IsPositive, Matches } from 'class-validator';

export class UpsertBudgetDto {
  @IsString()
  category: string;

  @IsInt()
  @IsPositive()
  amount: number;

  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'El mes debe tener formato YYYY-MM' })
  month: string;
}

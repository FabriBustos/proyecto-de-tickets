import { IsInt, IsPositive } from 'class-validator';

export class AddSavingsDto {
  @IsInt()
  @IsPositive()
  amount: number;
}

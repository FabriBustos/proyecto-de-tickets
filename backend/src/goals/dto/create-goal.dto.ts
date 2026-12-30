import { IsString, IsNotEmpty, IsInt, IsPositive, Matches, MinLength } from 'class-validator';

export class CreateGoalDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  title: string;

  @IsInt()
  @IsPositive()
  targetAmount: number;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener formato YYYY-MM-DD' })
  deadline: string;
}

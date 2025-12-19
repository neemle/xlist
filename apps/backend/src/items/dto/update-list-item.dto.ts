import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateListItemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  text?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9999)
  count?: number;

  @IsOptional()
  @IsBoolean()
  isChecked?: boolean;
}

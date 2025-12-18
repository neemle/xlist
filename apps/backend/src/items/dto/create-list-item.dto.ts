import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateListItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  text!: string;
}


import { ArrayNotEmpty, IsArray, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class ExtractToListDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  itemIds!: string[];

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;
}

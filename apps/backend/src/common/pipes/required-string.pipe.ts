import { BadRequestException, type PipeTransform } from '@nestjs/common';

export class RequiredStringPipe implements PipeTransform<unknown, string> {
  constructor(private readonly fieldName: string) {}

  transform(value: unknown): string {
    if (typeof value !== 'string') {
      throw new BadRequestException(`${this.fieldName} is required`);
    }
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${this.fieldName} is required`);
    }
    return trimmed;
  }
}


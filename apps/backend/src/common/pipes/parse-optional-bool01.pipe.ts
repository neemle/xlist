import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';

@Injectable()
export class ParseOptionalBool01Pipe implements PipeTransform<string | undefined, boolean | undefined> {
  transform(value: string | undefined): boolean | undefined {
    if (value === undefined) {
      return undefined;
    }

    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      return undefined;
    }

    if (normalized === '0' || normalized === 'false') {
      return false;
    }
    if (normalized === '1' || normalized === 'true') {
      return true;
    }
    throw new BadRequestException('isTemplate must be 0 or 1');
  }
}

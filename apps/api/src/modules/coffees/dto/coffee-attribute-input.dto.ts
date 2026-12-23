import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export const MAX_COFFEE_ATTRIBUTES = 8;

export class CoffeeAttributeInputDto {
  @IsString()
  @IsNotEmpty()
  attributeId!: string;

  /** How noticeable the attribute is, on the catalog's 1-5 scale. */
  @IsOptional()
  @IsNumber({}, { message: 'strength must be a valid number' })
  @Min(1)
  @Max(5)
  strength?: number | null;
}

/** Validates a complete set of attributes for one coffee. */
export const IsCoffeeAttributeList = () =>
  applyDecorators(
    IsArray(),
    ArrayMaxSize(MAX_COFFEE_ATTRIBUTES),
    ArrayUnique((item?: CoffeeAttributeInputDto | null) => item?.attributeId, {
      message: 'attributes must not contain the same attributeId twice',
    }),
    ValidateNested({ each: true }),
    Type(() => CoffeeAttributeInputDto),
  );

import { CoffeeFormat, CoffeeReviewStatus } from '@brewquest/db';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsOptionalNotNull } from '../../../common/decorators/is-optional-not-null.decorator';
import { CoffeeAttributeInputDto, IsCoffeeAttributeList } from './coffee-attribute-input.dto';

export const REVIEWABLE_COFFEE_STATUSES = [
  CoffeeReviewStatus.VERIFIED,
  CoffeeReviewStatus.REJECTED,
] as const;

export type ReviewableCoffeeStatus = (typeof REVIEWABLE_COFFEE_STATUSES)[number];

export class ReviewCoffeeDto {
  @IsIn(REVIEWABLE_COFFEE_STATUSES, {
    message: 'reviewStatus must be VERIFIED or REJECTED',
  })
  reviewStatus!: ReviewableCoffeeStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewNotes?: string;

  /** Required for VERIFIED unless the coffee already has a format. */
  @IsOptionalNotNull()
  @IsEnum(CoffeeFormat)
  format?: CoffeeFormat;

  /** Replaces the coffee's whole attribute set; omit to keep the current one. */
  @IsOptionalNotNull()
  @IsCoffeeAttributeList()
  attributes?: CoffeeAttributeInputDto[];
}

import { CoffeeReviewStatus } from '@brewquest/db';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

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
}

import { BrewMethod } from '@brewquest/db';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsOptionalNotNull } from '../../../common/decorators/is-optional-not-null.decorator';
import { IsPastDateTime } from '../../../common/decorators/is-past-date-time.decorator';

/** Everything except coffee, method and rating is optional: a spoon of instant has no recipe. */
export class BrewLogDetailsDto {
  /** Defaults to now. */
  @IsOptionalNotNull()
  @IsPastDateTime()
  brewedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  tastingNotes?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(1000)
  coffeeDoseGrams?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000)
  waterAmountMl?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  waterTempCelsius?: number | null;

  /** Up to 48 hours, for cold brew. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(172_800)
  brewTimeSeconds?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  grindSize?: string | null;
}

export class CreateBrewLogDto extends BrewLogDetailsDto {
  @IsString()
  @IsNotEmpty()
  coffeeId!: string;

  @IsEnum(BrewMethod)
  brewMethod!: BrewMethod;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;
}

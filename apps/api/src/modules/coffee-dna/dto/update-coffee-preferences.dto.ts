import { ExperienceTier } from '@brewquest/db';
import { ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsNotEmpty, IsString } from 'class-validator';

const MAX_ATTRIBUTES = 10;

/** Onboarding answers. A PUT replaces all of them, so every field is required. */
export class UpdateCoffeePreferencesDto {
  @IsEnum(ExperienceTier)
  experienceTier!: ExperienceTier;

  @IsArray()
  @ArrayMaxSize(MAX_ATTRIBUTES)
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  likedAttributeIds!: string[];

  @IsArray()
  @ArrayMaxSize(MAX_ATTRIBUTES)
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  dislikedAttributeIds!: string[];
}

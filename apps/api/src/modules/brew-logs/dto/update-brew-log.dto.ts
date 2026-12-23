import { BrewMethod } from '@brewquest/db';
import { IsEnum, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { IsOptionalNotNull } from '../../../common/decorators/is-optional-not-null.decorator';
import { BrewLogDetailsDto } from './create-brew-log.dto';

/** Omitted fields stay unchanged; null clears notes and recipe fields. */
export class UpdateBrewLogDto extends BrewLogDetailsDto {
  @IsOptionalNotNull()
  @IsString()
  @IsNotEmpty()
  coffeeId?: string;

  @IsOptionalNotNull()
  @IsEnum(BrewMethod)
  brewMethod?: BrewMethod;

  @IsOptionalNotNull()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;
}

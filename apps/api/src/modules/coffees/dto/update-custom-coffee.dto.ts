import { CoffeeFormat } from '@brewquest/db';
import { IsEnum } from 'class-validator';
import { IsOptionalNotNull } from '../../../common/decorators/is-optional-not-null.decorator';
import { CoffeeAttributeInputDto, IsCoffeeAttributeList } from './coffee-attribute-input.dto';
import { UpdateCoffeeDto } from './update-coffee.dto';

export class UpdateCustomCoffeeDto extends UpdateCoffeeDto {
  @IsOptionalNotNull()
  @IsEnum(CoffeeFormat)
  format?: CoffeeFormat;

  /** Replaces the whole set; an empty array removes all attributes. */
  @IsOptionalNotNull()
  @IsCoffeeAttributeList()
  attributes?: CoffeeAttributeInputDto[];
}

import { CoffeeFormat } from '@brewquest/db';
import { IsEnum } from 'class-validator';
import { IsOptionalNotNull } from '../../../common/decorators/is-optional-not-null.decorator';
import { CoffeeAttributeInputDto, IsCoffeeAttributeList } from './coffee-attribute-input.dto';
import { CreateCoffeeDto } from './create-coffee.dto';

export class CreateCustomCoffeeDto extends CreateCoffeeDto {
  @IsEnum(CoffeeFormat)
  format!: CoffeeFormat;

  @IsOptionalNotNull()
  @IsCoffeeAttributeList()
  attributes?: CoffeeAttributeInputDto[];
}

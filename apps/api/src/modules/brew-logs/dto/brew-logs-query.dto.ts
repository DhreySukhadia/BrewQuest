import { BrewMethod } from '@brewquest/db';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class BrewLogsQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  coffeeId?: string;

  @IsOptional()
  @IsEnum(BrewMethod)
  brewMethod?: BrewMethod;
}

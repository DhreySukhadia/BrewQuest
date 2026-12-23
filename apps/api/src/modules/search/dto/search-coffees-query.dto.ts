import { AttributeCategory, CoffeeFormat } from '@brewquest/db';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export const COFFEE_SEARCH_SORTS = ['relevance', 'name', 'newest'] as const;
export type CoffeeSearchSort = (typeof COFFEE_SEARCH_SORTS)[number];

/** `?x=a` arrives as a string and `?x=a&x=b` as an array; both become an array. */
const ToArray = () =>
  Transform(({ value }) => (value === undefined || Array.isArray(value) ? value : [value]));

export class SearchCoffeesQueryDto extends PaginationDto {
  /** Every word must match the start of a word in the coffee's searchable text. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  roasterId?: string;

  /** Repeatable; matches any of the given formats. */
  @IsOptional()
  @ToArray()
  @ArrayMaxSize(10)
  @IsEnum(CoffeeFormat, { each: true })
  format?: CoffeeFormat[];

  /** Repeatable; the coffee must have all of the given attributes. */
  @IsOptional()
  @ToArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  attributeId?: string[];

  /** The coffee must have at least one attribute in this category. */
  @IsOptional()
  @IsEnum(AttributeCategory)
  category?: AttributeCategory;

  /** Defaults to relevance when `q` is given, otherwise name. */
  @IsOptional()
  @IsIn(COFFEE_SEARCH_SORTS)
  sort?: CoffeeSearchSort;
}

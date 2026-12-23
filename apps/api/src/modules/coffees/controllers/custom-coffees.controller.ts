import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CustomCoffeesService } from '../services/custom-coffees.service';
import { CreateCustomCoffeeDto } from '../dto/create-custom-coffee.dto';
import { UpdateCustomCoffeeDto } from '../dto/update-custom-coffee.dto';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('custom-coffees')
@UseGuards(AuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class CustomCoffeesController {
  constructor(private readonly customCoffeesService: CustomCoffeesService) {}

  @Get()
  findAll(@Query() query: PaginationDto, @CurrentUser() user: AuthUser) {
    return this.customCoffeesService.findAll(user.id, query);
  }

  @Post()
  create(@Body() dto: CreateCustomCoffeeDto, @CurrentUser() user: AuthUser) {
    return this.customCoffeesService.create(dto, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.customCoffeesService.findOne(id, user.id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCustomCoffeeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.customCoffeesService.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.customCoffeesService.remove(id, user.id);
  }
}

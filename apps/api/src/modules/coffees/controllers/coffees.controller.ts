import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { Role } from '@brewquest/db';
import { CoffeesService } from '../services/coffees.service';
import { CreateCoffeeDto } from '../dto/create-coffee.dto';
import { ReviewCoffeeDto } from '../dto/review-coffee.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('coffees')
export class CoffeesController {
  constructor(private readonly coffeesService: CoffeesService) {}

  @Get()
  findAll() {
    return this.coffeesService.findAll();
  }

  @Get('roaster/:roasterId')
  findByRoaster(@Param('roasterId') roasterId: string) {
    return this.coffeesService.findByRoaster(roasterId);
  }

  @Get(':id/attributes')
  findAttributes(@Param('id') id: string) {
    return this.coffeesService.findAttributes(id);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.coffeesService.findById(id);
  }

  @Post()
  @UseGuards(AuthGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  create(@Body() dto: CreateCoffeeDto, @CurrentUser() user: AuthUser) {
    return this.coffeesService.create(dto, user.id);
  }

  @Patch(':id/review')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  review(
    @Param('id') id: string,
    @Body() dto: ReviewCoffeeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coffeesService.review(id, dto, user.id);
  }
}

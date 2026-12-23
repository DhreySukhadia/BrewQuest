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
import { BrewLogsService } from '../services/brew-logs.service';
import { BrewLogsQueryDto } from '../dto/brew-logs-query.dto';
import { CreateBrewLogDto } from '../dto/create-brew-log.dto';
import { UpdateBrewLogDto } from '../dto/update-brew-log.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('brew-logs')
@UseGuards(AuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class BrewLogsController {
  constructor(private readonly brewLogsService: BrewLogsService) {}

  @Get()
  findAll(@Query() query: BrewLogsQueryDto, @CurrentUser() user: AuthUser) {
    return this.brewLogsService.findAll(user.id, query);
  }

  @Post()
  create(@Body() dto: CreateBrewLogDto, @CurrentUser() user: AuthUser) {
    return this.brewLogsService.create(dto, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.brewLogsService.findOne(id, user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBrewLogDto, @CurrentUser() user: AuthUser) {
    return this.brewLogsService.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.brewLogsService.remove(id, user.id);
  }
}

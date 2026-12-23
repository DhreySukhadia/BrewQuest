import { Controller, Get, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { SearchService } from '../services/search.service';
import { SearchCoffeesQueryDto } from '../dto/search-coffees-query.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('search')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  /** Public catalog only. Never reads the session, so it cannot return private coffees. */
  @Get('coffees')
  searchCoffees(@Query() query: SearchCoffeesQueryDto) {
    return this.searchService.searchCatalog(query);
  }

  /** Public catalog plus the signed-in user's own custom coffees, for choosing what to log. */
  @Get('coffee-picker')
  @UseGuards(AuthGuard)
  searchCoffeePicker(@Query() query: SearchCoffeesQueryDto, @CurrentUser() user: AuthUser) {
    return this.searchService.searchPicker(query, user.id);
  }
}

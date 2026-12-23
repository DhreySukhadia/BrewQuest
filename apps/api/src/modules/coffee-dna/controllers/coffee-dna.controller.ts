import { Body, Controller, Get, Put, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { CoffeeDnaService } from '../services/coffee-dna.service';
import { UpdateCoffeePreferencesDto } from '../dto/update-coffee-preferences.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('coffee-dna')
@UseGuards(AuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class CoffeeDnaController {
  constructor(private readonly coffeeDnaService: CoffeeDnaService) {}

  @Get()
  getDna(@CurrentUser() user: AuthUser) {
    return this.coffeeDnaService.getDna(user.id);
  }

  @Put('preferences')
  updatePreferences(@Body() dto: UpdateCoffeePreferencesDto, @CurrentUser() user: AuthUser) {
    return this.coffeeDnaService.updatePreferences(user.id, dto);
  }
}

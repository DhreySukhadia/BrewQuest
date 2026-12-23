import { Controller, Get, UseGuards } from '@nestjs/common';
import { PassportService } from '../services/passport.service';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('passport')
@UseGuards(AuthGuard)
export class PassportController {
  constructor(private readonly passportService: PassportService) {}

  @Get()
  getPassport(@CurrentUser() user: AuthUser) {
    return this.passportService.getPassport(user.id);
  }
}

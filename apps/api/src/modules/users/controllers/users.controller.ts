import { Controller, ForbiddenException, Get, Param, UseGuards } from '@nestjs/common';
import { Role } from '@brewquest/db';
import { UsersService } from '../services/users.service';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  findProfile(@Param('id') id: string, @CurrentUser() currentUser: AuthUser) {
    // Checked before the lookup, so other users cannot probe which IDs exist.
    if (currentUser.id !== id && currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('You can only access your own profile');
    }

    return this.usersService.findProfile(id);
  }
}

import { Controller, Get, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { RecommendationsService } from '../services/recommendations.service';
import { RecommendationsQueryDto } from '../dto/recommendations-query.dto';
import { AuthGuard } from '../../../common/guards/auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../../lib/auth';

@Controller('recommendations')
@UseGuards(AuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Get()
  getRecommendations(@Query() { limit }: RecommendationsQueryDto, @CurrentUser() user: AuthUser) {
    return this.recommendationsService.getRecommendations(user.id, limit);
  }
}

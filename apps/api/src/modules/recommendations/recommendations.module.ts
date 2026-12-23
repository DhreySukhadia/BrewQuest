import { Module } from '@nestjs/common';
import { CoffeeDnaModule } from '../coffee-dna/coffee-dna.module';
import { RecommendationsController } from './controllers/recommendations.controller';
import { RecommendationsService } from './services/recommendations.service';

@Module({
  imports: [CoffeeDnaModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
  exports: [RecommendationsService],
})
export class RecommendationsModule {}

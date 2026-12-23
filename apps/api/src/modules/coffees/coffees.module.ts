import { Module } from '@nestjs/common';
import { CoffeesController } from './controllers/coffees.controller';
import { CustomCoffeesController } from './controllers/custom-coffees.controller';
import { CoffeesService } from './services/coffees.service';
import { CustomCoffeesService } from './services/custom-coffees.service';

@Module({
  controllers: [CoffeesController, CustomCoffeesController],
  providers: [CoffeesService, CustomCoffeesService],
  exports: [CoffeesService],
})
export class CoffeesModule {}

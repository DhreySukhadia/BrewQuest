import { Module } from '@nestjs/common';
import { PassportModule } from '../passport/passport.module';
import { BrewLogsController } from './controllers/brew-logs.controller';
import { BrewLogsService } from './services/brew-logs.service';

@Module({
  imports: [PassportModule],
  controllers: [BrewLogsController],
  providers: [BrewLogsService],
  exports: [BrewLogsService],
})
export class BrewLogsModule {}

import { Module } from '@nestjs/common';
import { PassportController } from './controllers/passport.controller';
import { PassportService } from './services/passport.service';

@Module({
  controllers: [PassportController],
  providers: [PassportService],
  exports: [PassportService],
})
export class PassportModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CoffeesModule } from './modules/coffees/coffees.module';
import { RoastersModule } from './modules/roasters/roasters.module';
import { AttributesModule } from './modules/attributes/attributes.module';
import { SearchModule } from './modules/search/search.module';
import appConfig from './config/app.config';
import authConfig from './config/auth.config';
import databaseConfig from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, authConfig, databaseConfig],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    CoffeesModule,
    RoastersModule,
    AttributesModule,
    SearchModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

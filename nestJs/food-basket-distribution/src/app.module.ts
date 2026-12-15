import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SeedModule } from './seed/seed.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { FamiliesModule } from './families/families.module.js';
import { CampaignsModule } from './campaigns/campaigns.module.js';
import { DistributionsModule } from './distributions/distributions.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    SeedModule,
    AuthModule,
    UsersModule,
    FamiliesModule,
    CampaignsModule,
    DistributionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

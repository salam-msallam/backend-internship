import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DistributionsController } from './distributions.controller.js';
import { DistributionsService } from './distributions.service.js';

@Module({
  imports: [AuthModule],
  controllers: [DistributionsController],
  providers: [DistributionsService],
})
export class DistributionsModule {}

import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedAdmin();
  }

  private async seedAdmin(): Promise<void> {
    const name = this.configService.getOrThrow<string>('ADMIN_NAME');

    const email = this.configService
      .getOrThrow<string>('ADMIN_EMAIL')
      .trim()
      .toLowerCase();

    const password = this.configService.getOrThrow<string>('ADMIN_PASSWORD');

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      if (existingUser.role !== Role.ADMIN) {
        throw new Error('Admin email is already in use');
      }

      this.logger.log('Admin account already exists');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name,
        email,
        password: hashedPassword,
        role: Role.ADMIN,
      },
    });

    if (admin.role !== Role.ADMIN) {
      throw new Error('Admin email is already in use');
    }

    this.logger.log('Admin account is ready');
  }
}

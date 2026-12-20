import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDistributionDto } from './dto/create-distribution.dto.js';

const MAX_TRANSACTION_ATTEMPTS = 3;

@Injectable()
export class DistributionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    createDistributionDto: CreateDistributionDto,
    volunteerId: number,
  ) {
    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      try {
        return await this.createInTransaction(
          createDistributionDto,
          volunteerId,
        );
      } catch (error) {
        if (
          this.isPrismaError(error, 'P2034') &&
          attempt < MAX_TRANSACTION_ATTEMPTS
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ConflictException(
      'Distribution could not be completed due to concurrent requests',
    );
  }

  private createInTransaction(
    createDistributionDto: CreateDistributionDto,
    volunteerId: number,
  ) {
    const { familyId, campaignId } = createDistributionDto;

    return this.prisma.$transaction(
      async (tx) => {
        const family = await tx.family.findUnique({
          where: { id: familyId },
          select: { id: true },
        });

        if (!family) {
          throw new NotFoundException('Family not found');
        }

        const existingDistribution = await tx.distribution.findUnique({
          where: {
            familyId_campaignId: { familyId, campaignId },
          },
          select: { id: true },
        });

        if (existingDistribution) {
          throw new ConflictException(
            'This family has already received a basket from this campaign',
          );
        }

        const incrementedCampaign = await tx.campaign.updateMany({
          where: {
            id: campaignId,
            distributedBaskets: {
              lt: tx.campaign.fields.totalBaskets,
            },
          },
          data: {
            distributedBaskets: { increment: 1 },
          },
        });

        if (incrementedCampaign.count === 0) {
          const campaign = await tx.campaign.findUnique({
            where: { id: campaignId },
            select: { id: true },
          });

          if (!campaign) {
            throw new NotFoundException('Campaign not found');
          }

          throw new ConflictException(
            'No baskets are remaining in this campaign',
          );
        }

        return tx.distribution.create({
          data: {
            familyId,
            campaignId,
            volunteerId,
          },
          select: {
            id: true,
            distributedAt: true,
            family: {
              select: {
                id: true,
                fatherName: true,
                phone: true,
                region: true,
                membersCount: true,
              },
            },
            campaign: {
              select: {
                id: true,
                name: true,
                date: true,
                totalBaskets: true,
                distributedBaskets: true,
              },
            },
            volunteer: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        });
      },
      {
        maxWait: 5_000,
        timeout: 10_000,
      },
    );
  }

  private isPrismaError(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}

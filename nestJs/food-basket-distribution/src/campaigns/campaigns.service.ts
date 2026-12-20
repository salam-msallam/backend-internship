import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { POSTGRES_INTEGER_MAX } from '../common/database-limits.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CampaignReportQueryDto } from './dto/campaign-report-query.dto.js';
import type { CreateCampaignDto } from './dto/create-campaign.dto.js';

interface CampaignReportCursor {
  version: 1;
  campaignId: number;
  familyId: number;
}

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  create(createCampaignDto: CreateCampaignDto) {
    return this.prisma.campaign.create({
      data: {
        name: createCampaignDto.name.trim(),
        date: new Date(createCampaignDto.date),
        totalBaskets: createCampaignDto.totalBaskets,
      },
    });
  }

  async findAll() {
    const campaigns = await this.prisma.campaign.findMany({
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });

    return campaigns.map((campaign) => ({
      ...campaign,
      remainingBaskets: campaign.totalBaskets - campaign.distributedBaskets,
    }));
  }

  async getReport(campaignId: number, query: CampaignReportQueryDto) {
    const cursor = query.cursor
      ? this.decodeReportCursor(query.cursor, campaignId)
      : null;

    return this.prisma.$transaction(async (tx) => {
      const campaign = await tx.campaign.findUnique({
        where: { id: campaignId },
        select: {
          id: true,
          name: true,
          date: true,
          totalBaskets: true,
          distributedBaskets: true,
          createdAt: true,
        },
      });

      if (!campaign) {
        throw new NotFoundException('Campaign not found');
      }

      const notReceivedWhere = {
        distributions: {
          none: { campaignId },
        },
      } as const;
      const [totalFamiliesNotReceived, rows] = await Promise.all([
        tx.family.count({ where: notReceivedWhere }),
        tx.family.findMany({
          where: {
            ...notReceivedWhere,
            ...(cursor ? { id: { gt: cursor.familyId } } : {}),
          },
          select: {
            id: true,
            fatherName: true,
            phone: true,
            region: true,
            membersCount: true,
            createdAt: true,
          },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
        }),
      ]);
      const hasNextPage = rows.length > query.limit;
      const data = hasNextPage ? rows.slice(0, query.limit) : rows;
      const lastFamily = data.at(-1);

      return {
        campaign: {
          ...campaign,
          remainingBaskets: campaign.totalBaskets - campaign.distributedBaskets,
        },
        totalFamiliesNotReceived,
        familiesNotReceived: {
          data,
          pageInfo: {
            hasNextPage,
            nextCursor:
              hasNextPage && lastFamily
                ? this.encodeReportCursor(campaignId, lastFamily.id)
                : null,
          },
        },
      };
    });
  }

  private encodeReportCursor(campaignId: number, familyId: number): string {
    const cursor: CampaignReportCursor = {
      version: 1,
      campaignId,
      familyId,
    };

    return Buffer.from(JSON.stringify(cursor)).toString('base64url');
  }

  private decodeReportCursor(
    encodedCursor: string,
    campaignId: number,
  ): CampaignReportCursor {
    try {
      const cursor = JSON.parse(
        Buffer.from(encodedCursor, 'base64url').toString('utf8'),
      ) as Partial<CampaignReportCursor>;

      if (
        cursor.version !== 1 ||
        cursor.campaignId !== campaignId ||
        !Number.isInteger(cursor.familyId) ||
        Number(cursor.familyId) <= 0 ||
        Number(cursor.familyId) > POSTGRES_INTEGER_MAX
      ) {
        throw new Error('Invalid cursor data');
      }

      return cursor as CampaignReportCursor;
    } catch {
      throw new BadRequestException(
        'Invalid cursor or cursor does not belong to this campaign report',
      );
    }
  }
}

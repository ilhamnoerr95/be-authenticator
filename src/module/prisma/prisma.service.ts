import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma/client';
// import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('database');

  // versi 7
  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });

    super({ adapter });
  }

  async onModuleInit() {
    // console.log('DATABASE_URL:', process.env.DATABASE_URL);
    await this.$connect();
    this.logger.log('✅ Prisma connected to database');
  }
  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.warn('🛑 Prisma disconnected from database');
  }
}

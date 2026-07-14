import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ClientAppController } from './client-app.controller';
import { ClientAppService } from './client-app.service';

@Module({
  imports: [PrismaModule],
  controllers: [ClientAppController],
  providers: [ClientAppService],
  exports: [ClientAppService],
})
export class ClientAppModule {}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientAppDto } from './dto/create-client-app.dto';

@Injectable()
export class ClientAppService {
  constructor(private readonly prisma: PrismaService) {}

  async createClientApp(dto: CreateClientAppDto) {
    const clientId = this.generateClientId(dto.name);
    const rawSecret = this.generateClientSecret();
    const hashedSecret = await bcrypt.hash(rawSecret, 10);

    // Check if clientId already exists (unlikely but possible)
    const existing = await this.prisma.clientApp.findUnique({
      where: { clientId },
    });

    if (existing) {
      throw new ConflictException('Generated clientId already exists. Please try again.');
    }

    const clientApp = await this.prisma.clientApp.create({
      data: {
        name: dto.name,
        clientId,
        clientSecret: hashedSecret,
      },
    });

    // Return raw secret only once — cannot be retrieved again
    return {
      id: clientApp.id,
      name: clientApp.name,
      clientId: clientApp.clientId,
      clientSecret: rawSecret, // plain text, shown only this one time
      createdAt: clientApp.createdAt,
      message: 'Simpan clientSecret ini! Tidak bisa dilihat lagi setelah ini.',
    };
  }

  async getAllClientApps() {
    const apps = await this.prisma.clientApp.findMany({
      select: {
        id: true,
        name: true,
        clientId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return apps;
  }

  async resetTwoFactor(userId: string) {
    const user = await this.prisma.identityUser.findUnique({
      where: { id: userId },
      include: { twoFactorSecret: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isTwoFactorEnabled && !user.twoFactorSecret) {
      return {
        success: true,
        message: 'User does not have 2FA enabled. No action needed.',
      };
    }

    await this.prisma.$transaction(async (tx) => {
      // Hapus secret
      await tx.twoFactorSecret.deleteMany({ where: { userId } });
      // Reset flag
      await tx.identityUser.update({
        where: { id: userId },
        data: { isTwoFactorEnabled: false },
      });
    });

    return {
      success: true,
      message: `2FA has been reset for user ${user.email}. User can setup 2FA again.`,
    };
  }

  /**
   * Generate clientId dari nama aplikasi + random suffix.
   * Contoh: "My E-Commerce App" → "my-e-commerce-app-a3f8b2"
   */
  private generateClientId(name: string): string {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    const randomSuffix = randomBytes(3).toString('hex'); // 6 karakter hex
    return `${slug}-${randomSuffix}`;
  }

  /**
   * Generate random clientSecret (32 bytes → 64 karakter hex)
   */
  private generateClientSecret(): string {
    return randomBytes(32).toString('hex');
  }
}

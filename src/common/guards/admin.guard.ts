import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const adminKey = request.headers['x-admin-key'] as string;

    if (!adminKey) {
      throw new UnauthorizedException('Missing admin key');
    }

    const validAdminKey = this.configService.get<string>('ADMIN_API_KEY');

    if (!validAdminKey) {
      throw new UnauthorizedException('Admin API key not configured on server');
    }

    if (adminKey !== validAdminKey) {
      throw new UnauthorizedException('Invalid admin key');
    }

    return true;
  }
}

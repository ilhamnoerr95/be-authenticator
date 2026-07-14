import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiHeaders, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../common/guards/admin.guard';
import { ClientAppService } from './client-app.service';
import { AdminResetTwoFactorDto } from './dto/admin-reset-two-factor.dto';
import { CreateClientAppDto } from './dto/create-client-app.dto';

@ApiTags('Admin - Client Apps')
@ApiHeaders([
  { name: 'x-admin-key', required: true, description: 'Admin API Key' },
])
@UseGuards(AdminGuard)
@Controller({ path: 'admin', version: '1' })
export class ClientAppController {
  constructor(private readonly clientAppService: ClientAppService) {}

  @Post('client-apps')
  @ApiOperation({ summary: 'Register a new client application (returns clientSecret only once)' })
  @ApiResponse({ status: 201, description: 'Client app created successfully' })
  @ApiResponse({ status: 409, description: 'Generated clientId already exists' })
  async create(@Body() dto: CreateClientAppDto) {
    return this.clientAppService.createClientApp(dto);
  }

  @Get('client-apps')
  @ApiOperation({ summary: 'List all registered client applications' })
  @ApiResponse({ status: 200, description: 'List of client apps (without secrets)' })
  async findAll() {
    return this.clientAppService.getAllClientApps();
  }

  @Post('two-factors/reset')
  @ApiOperation({ summary: 'Reset 2FA for a user (admin use when user is locked out)' })
  @ApiResponse({ status: 200, description: '2FA reset successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resetTwoFactor(@Body() dto: AdminResetTwoFactorDto) {
    return this.clientAppService.resetTwoFactor(dto.userId);
  }
}

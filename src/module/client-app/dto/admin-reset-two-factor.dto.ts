import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class AdminResetTwoFactorDto {
  @ApiProperty({
    description: 'User ID yang ingin di-reset 2FA-nya',
    example: 'uuid-user-id',
  })
  @IsString()
  @IsNotEmpty()
  userId: string;
}

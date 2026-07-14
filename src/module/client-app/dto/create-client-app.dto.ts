import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateClientAppDto {
  @ApiProperty({
    description: 'Nama aplikasi yang akan didaftarkan',
    example: 'My E-Commerce App',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string;
}

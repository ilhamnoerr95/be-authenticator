import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import { throttleConfig } from '../config/throttle.config';
import { AuthService } from './auth.service';
import { RegisterUser } from './dto/register-auth';
import { LoginUser } from './dto/login-auth';
// import { UpdateAuthDto } from './dto/update-auth.dto';

@ApiTags('auth')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // create users — tight limit to curb signup spam / abuse
  @Throttle({
    default: { limit: throttleConfig.authLimit, ttl: throttleConfig.authTtl },
  })
  @Post('register')
  async create(@Body() registerUserDto: RegisterUser) {
    const result = await this.authService.create(registerUserDto);
    return result;
  }

  // login users — tight limit to slow brute-force / credential stuffing
  @Throttle({
    default: { limit: throttleConfig.authLimit, ttl: throttleConfig.authTtl },
  })
  @Post('login')
  async login(@Body() loginUserDto: LoginUser) {
    return this.authService.login(loginUserDto);
  }

  @Get()
  findAll() {
    return this.authService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.authService.findOne(+id);
  }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateAuthDto: UpdateAuthDto) {
  //   return this.authService.update(+id, updateAuthDto);
  // }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.authService.remove(+id);
  }
}

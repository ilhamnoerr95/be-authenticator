import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginUser } from './dto/login-auth';
import { RegisterUser } from './dto/register-auth';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    create: jest.Mock;
    login: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      create: jest.fn(),
      login: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('register delegates to AuthService.create and returns its result', async () => {
    const result = { token: 't', user: { id: 'u1', email: 'a@b.com' } };
    authService.create.mockResolvedValue(result);

    const dto = new RegisterUser('a@b.com', 'Secret@123');
    await expect(controller.create(dto)).resolves.toBe(result);
    expect(authService.create).toHaveBeenCalledWith(dto);
  });

  it('login delegates to AuthService.login and returns its result', async () => {
    const result = { token: 't', user: { id: 'u1', email: 'a@b.com' } };
    authService.login.mockResolvedValue(result);

    const dto = new LoginUser('a@b.com', 'Secret@123');
    await expect(controller.login(dto)).resolves.toBe(result);
    expect(authService.login).toHaveBeenCalledWith(dto);
  });
});

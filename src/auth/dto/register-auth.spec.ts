import { validate } from 'class-validator';
import { PASSWORD_RULE, RegisterUser } from './register-auth';

async function passwordErrors(password: string): Promise<string[]> {
  const dto = new RegisterUser('user@example.com', password);
  const errors = await validate(dto);
  const pw = errors.find((e) => e.property === 'password');
  return pw ? Object.values(pw.constraints ?? {}) : [];
}

describe('RegisterUser password policy', () => {
  it('accepts a strong password', async () => {
    await expect(passwordErrors('Secret@123')).resolves.toEqual([]);
  });

  it.each([
    ['too short', 'Aa@1'],
    ['no uppercase', 'secret@123'],
    ['no lowercase', 'SECRET@123'],
    ['no number', 'Secret@abc'],
    ['no special char', 'Secret1234'],
    ['empty', ''],
  ])('rejects %s', async (_label, password) => {
    await expect(passwordErrors(password)).resolves.not.toEqual([]);
  });

  it('rejects an invalid email', async () => {
    const dto = new RegisterUser('not-an-email', 'Secret@123');
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  describe('PASSWORD_RULE regex', () => {
    it.each(['Secret@123', 'Abcdef1!', 'P@ssw0rd'])('matches %s', (p) => {
      expect(PASSWORD_RULE.test(p)).toBe(true);
    });

    it.each(['short1!', 'alllower1!', 'NOLOWER1!', 'NoNumber!!', 'NoSpecial1'])(
      'does not match %s',
      (p) => {
        expect(PASSWORD_RULE.test(p)).toBe(false);
      },
    );
  });
});

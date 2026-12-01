import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuditoriaQueryDto } from '../../src/auditoria/dto/auditoria-query.dto';

describe('AuditoriaQueryDto', () => {
  it('transforms pagination query values into numbers', async () => {
    const query = plainToInstance(AuditoriaQueryDto, {
      limit: '25',
      offset: '50',
    });

    await expect(validate(query)).resolves.toHaveLength(0);
    expect(query).toEqual({ limit: 25, offset: 50 });
  });

  it('rejects limits above the maximum and negative offsets', async () => {
    const query = plainToInstance(AuditoriaQueryDto, {
      limit: '101',
      offset: '-1',
    });

    await expect(validate(query)).resolves.toHaveLength(2);
  });
});

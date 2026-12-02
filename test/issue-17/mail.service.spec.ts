import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import { MailService } from '../../src/auth/mail.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('MailService', () => {
  const sendMail = jest.fn().mockResolvedValue(undefined);
  const configuration: Record<string, string> = {
    MAIL_HOST: 'smtp.example.test',
    MAIL_PORT: '465',
    MAIL_SECURE: 'true',
    MAIL_USER: 'access@example.test',
    MAIL_PASS: 'fake-app-password',
    MAIL_FROM: 'access@example.test',
    FRONTEND_URL: 'https://portal.example.test',
  };
  let service: MailService;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(createTransport).mockReturnValue(
      { sendMail } as unknown as Transporter,
    );
    const config = {
      get: <T>(key: string, defaultValue?: T) =>
        (configuration[key] as T | undefined) ?? defaultValue,
    } as unknown as ConfigService;
    service = new MailService(config);
  });

  it('sends the approved applicant their login id and one-time password setup link', async () => {
    await service.sendApprovedApplicantSetup(
      'aspirante@example.test',
      'María Gómez',
      'one-time-token',
    );

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.example.test',
      port: 465,
      secure: true,
      auth: { user: 'access@example.test', pass: 'fake-app-password' },
    });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'aspirante@example.test',
      html: expect.stringContaining('<strong>aspirante@example.test</strong>'),
    }));
    expect(sendMail.mock.calls[0][0].text).toContain('aspirante@example.test');
    expect(sendMail.mock.calls[0][0].text).toContain(
      'https://portal.example.test/establecer-contrasena?token=one-time-token',
    );
  });
});

import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, mkdtempSync, rmSync } from 'fs';
import * as os from 'os';
import * as path from 'path';
import { EvidenciaStorageService } from '../../src/inventario/evidencia-storage.service';
import { UploadedEvidenceFile } from '../../src/inventario/interfaces/uploaded-evidence-file.interface';

describe('EvidenciaStorageService', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(os.tmpdir(), 'san-martin-storage-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  const makeFile = (overrides: Partial<UploadedEvidenceFile> = {}): UploadedEvidenceFile => ({
    originalname: 'foto cama (1).jpg',
    mimetype: 'image/jpeg',
    size: 16,
    buffer: Buffer.from('fake-image-bytes'),
    ...overrides,
  });

  it('builds an external storage URL when STORAGE_ENDPOINT and STORAGE_BUCKET are set', async () => {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'STORAGE_ENDPOINT') return 'https://s3.example.com/';
        if (key === 'STORAGE_BUCKET') return 'san-martin-media';
        return '';
      }),
    } as unknown as ConfigService;

    const service = new EvidenciaStorageService(config);
    const result = await service.storeFile('check-in-1', makeFile());

    expect(result.url).toMatch(
      /^https:\/\/s3\.example\.com\/san-martin-media\/check-in\/check-in-1\/[0-9a-f-]+-foto_cama__1_\.jpg$/,
    );
    expect(result.nombreArchivo).toBe('foto_cama__1_.jpg');
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.tamanoBytes).toBe(16);
  });

  it('writes file to UPLOAD_DIR when external storage is not configured', async () => {
    const config = {
      get: jest.fn((key: string) => (key === 'UPLOAD_DIR' ? tempDir : '')),
    } as unknown as ConfigService;

    const service = new EvidenciaStorageService(config);
    const result = await service.storeFile('check-in-2', makeFile({ originalname: '../../cama.png', mimetype: 'image/png' }));

    expect(result.url).toMatch(/^\/uploads\/check-in\/check-in-2\/[0-9a-f-]+-cama\.png$/);
    const savedFilename = result.url.split('/').pop() as string;
    expect(existsSync(path.join(tempDir, 'check-in', 'check-in-2', savedFilename))).toBe(true);
    expect(result.nombreArchivo).toBe('cama.png');
  });

  it('rejects empty files', async () => {
    const service = new EvidenciaStorageService();

    await expect(
      service.storeFile('check-in-1', makeFile({ size: 0, buffer: Buffer.alloc(0) })),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects non-image files', async () => {
    const service = new EvidenciaStorageService();

    await expect(
      service.storeFile('check-in-1', makeFile({ originalname: 'doc.pdf', mimetype: 'application/pdf' })),
    ).rejects.toThrow(BadRequestException);
  });
});

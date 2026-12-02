import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';

@Injectable()
export class ReporteDanoEvidenceStorageService {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  async store(ticketId: string, file: UploadedEvidenceFile): Promise<string> {
    if (!file?.buffer?.length || !file.mimetype?.toLowerCase().startsWith('image/')) {
      throw new BadRequestException('La evidencia debe ser una imagen válida.');
    }

    const originalName = path.basename(file.originalname || 'evidencia')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 200);
    const filename = `${randomUUID()}-${originalName || 'evidencia'}`;
    const endpoint = this.getConfigValue('STORAGE_ENDPOINT');
    const bucket = this.getConfigValue('STORAGE_BUCKET');

    if (endpoint && bucket) {
      return `${endpoint.replace(/\/+$/, '')}/${bucket}/reportes-danos/${ticketId}/${filename}`;
    }

    const baseDir = this.getConfigValue('UPLOAD_DIR') || path.resolve(process.cwd(), 'uploads');
    const targetDir = path.join(baseDir, 'reportes-danos', ticketId);
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, filename), file.buffer);
    return `/uploads/reportes-danos/${ticketId}/${filename}`;
  }

  private getConfigValue(key: string): string {
    const value = this.configService?.get<string>(key) ?? process.env[key];
    return typeof value === 'string' ? value.trim() : '';
  }
}

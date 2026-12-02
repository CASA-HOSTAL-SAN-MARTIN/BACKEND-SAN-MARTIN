import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { UploadedEvidenceFile } from '../inventario/interfaces/uploaded-evidence-file.interface';

@Injectable()
export class IncidenteEvidenceStorageService {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  validate(file: UploadedEvidenceFile): void {
    const mimeType = file.mimetype?.toLowerCase();
    if (!file.buffer?.length || (!mimeType?.startsWith('image/') && mimeType !== 'application/pdf')) {
      throw new BadRequestException('La evidencia debe ser una imagen o un archivo PDF válido.');
    }
  }

  async store(id: string, file: UploadedEvidenceFile): Promise<{ url: string; nombre: string }> {
    this.validate(file);
    const original = path.basename(file.originalname || 'evidencia')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 200);
    const filename = `${randomUUID()}-${original || 'evidencia'}`;
    const endpoint = this.configService?.get<string>('STORAGE_ENDPOINT') ?? process.env.STORAGE_ENDPOINT ?? '';
    const bucket = this.configService?.get<string>('STORAGE_BUCKET') ?? process.env.STORAGE_BUCKET ?? '';
    if (endpoint.trim() && bucket.trim()) {
      return {
        url: `${endpoint.trim().replace(/\/+$/, '')}/${bucket.trim()}/incidentes/${id}/${filename}`,
        nombre: original,
      };
    }
    const baseDir =
      this.configService?.get<string>('UPLOAD_DIR') ?? process.env.UPLOAD_DIR ?? path.resolve(process.cwd(), 'uploads');
    await mkdir(path.join(baseDir, 'incidentes', id), { recursive: true });
    await writeFile(path.join(baseDir, 'incidentes', id, filename), file.buffer);
    return { url: `/uploads/incidentes/${id}/${filename}`, nombre: original };
  }
}

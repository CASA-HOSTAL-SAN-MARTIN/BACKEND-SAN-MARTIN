import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import * as path from 'path';
import { UploadedEvidenceFile } from './interfaces/uploaded-evidence-file.interface';

export interface StoredEvidenceMetadata {
  url: string;
  nombreArchivo: string;
  mimeType: string;
  tamanoBytes: number;
}

@Injectable()
export class EvidenciaStorageService {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  async storeFile(checkInId: string, file: UploadedEvidenceFile): Promise<StoredEvidenceMetadata> {
    this.validateImageFile(file);

    const safeOriginalName = this.sanitizeFilename(file.originalname);
    const uniqueFileName = `${randomUUID()}-${safeOriginalName}`;
    const tamanoBytes = file.size || file.buffer.length;

    const storageEndpoint = this.getConfigValue('STORAGE_ENDPOINT');
    const storageBucket = this.getConfigValue('STORAGE_BUCKET');

    if (storageEndpoint && storageBucket) {
      const normalizedEndpoint = storageEndpoint.replace(/\/+$/, '');
      const url = `${normalizedEndpoint}/${storageBucket}/check-in/${checkInId}/${uniqueFileName}`;
      return {
        url,
        nombreArchivo: safeOriginalName,
        mimeType: file.mimetype,
        tamanoBytes,
      };
    }

    const uploadBaseDir =
      this.getConfigValue('UPLOAD_DIR') || path.resolve(process.cwd(), 'uploads');
    const targetDir = path.join(uploadBaseDir, 'check-in', checkInId);
    const targetPath = path.join(targetDir, uniqueFileName);

    await mkdir(targetDir, { recursive: true });
    await writeFile(targetPath, file.buffer);

    return {
      url: `/uploads/check-in/${checkInId}/${uniqueFileName}`,
      nombreArchivo: safeOriginalName,
      mimeType: file.mimetype,
      tamanoBytes,
    };
  }

  private validateImageFile(file: UploadedEvidenceFile): void {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('El archivo de evidencia fotográfica está vacío');
    }

    if (!file.mimetype || !file.mimetype.toLowerCase().startsWith('image/')) {
      throw new BadRequestException(
        `El archivo "${file.originalname}" no es una imagen válida (tipo recibido: ${file.mimetype || 'desconocido'})`,
      );
    }
  }

  private sanitizeFilename(filename: string): string {
    const baseName = path.basename(filename || 'evidencia');
    const sanitized = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return sanitized || 'evidencia';
  }

  private getConfigValue(key: string): string {
    const value = this.configService?.get<string>(key) ?? process.env[key];
    return typeof value === 'string' ? value.trim() : '';
  }
}

import { request } from 'undici';
import { randomBytes } from 'crypto';
import { readFileSync } from 'fs';

/**
 * Multipart form data builder for file uploads
 */
export class MultipartBuilder {
  private boundary: string;
  private parts: Buffer[];

  constructor() {
    this.boundary = `----PingPongBoundary${randomBytes(16).toString('hex')}`;
    this.parts = [];
  }

  /**
   * Add a text field
   */
  addField(name: string, value: string): void {
    const part = [
      `--${this.boundary}\r\n`,
      `Content-Disposition: form-data; name="${name}"\r\n\r\n`,
      `${value}\r\n`
    ].join('');

    this.parts.push(Buffer.from(part, 'utf-8'));
  }

  /**
   * Add a file field
   */
  addFile(name: string, filePath: string, filename?: string, contentType?: string): void {
    const fileBuffer = readFileSync(filePath);
    const actualFilename = filename || filePath.split('/').pop() || 'file';
    const actualContentType = contentType || this.guessContentType(filePath);

    const header = [
      `--${this.boundary}\r\n`,
      `Content-Disposition: form-data; name="${name}"; filename="${actualFilename}"\r\n`,
      `Content-Type: ${actualContentType}\r\n\r\n`
    ].join('');

    this.parts.push(Buffer.from(header, 'utf-8'));
    this.parts.push(fileBuffer);
    this.parts.push(Buffer.from('\r\n', 'utf-8'));
  }

  /**
   * Get the multipart body
   */
  getBody(): Buffer {
    const ending = Buffer.from(`--${this.boundary}--\r\n`, 'utf-8');
    return Buffer.concat([...this.parts, ending]);
  }

  /**
   * Get the Content-Type header value
   */
  getContentType(): string {
    return `multipart/form-data; boundary=${this.boundary}`;
  }

  /**
   * Guess content type from file extension
   */
  private guessContentType(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase();
    
    const types: Record<string, string> = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'svg': 'image/svg+xml',
      'webp': 'image/webp',
      'pdf': 'application/pdf',
      'json': 'application/json',
      'xml': 'application/xml',
      'txt': 'text/plain',
      'html': 'text/html',
      'css': 'text/css',
      'js': 'application/javascript',
      'mp4': 'video/mp4',
      'mp3': 'audio/mpeg',
      'zip': 'application/zip',
      'csv': 'text/csv'
    };

    return types[ext || ''] || 'application/octet-stream';
  }
}

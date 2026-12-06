/**
 * The Great Garden School OS - Homework Attachment & Resource Validation Service
 * Enforces strict MIME categorization, extension whitelisting, size restrictions,
 * executable malware blocking, and URL sanitization.
 */

import { HomeworkAttachment, HomeworkResourceLink } from '../../types/homework';

const ALLOWED_EXTENSIONS = new Set([
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'odt',
  'ods', 'odp', 'csv', 'png', 'jpg', 'jpeg', 'webp', 'svg', 'gif',
  'zip', 'rar', '7z', 'tar', 'gz', 'json', 'ts', 'tsx', 'js', 'py',
  'java', 'c', 'cpp', 'html', 'css', 'md',
]);

const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'vbs', 'ps1', 'scr', 'jar', 'com', 'pif',
  'msi', 'bin', 'dll', 'sys', 'iso', 'app', 'dmg', 'reg', 'wsf',
]);

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_TOTAL_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

export class HomeworkAttachmentService {
  /**
   * Validates a single uploaded file
   */
  public static validateFile(file: { name: string; size: number; type?: string }): {
    isValid: boolean;
    error?: string;
    category?: HomeworkAttachment['mimeCategory'];
    extension?: string;
  } {
    const name = file.name.trim();
    if (!name) {
      return { isValid: false, error: 'Filename cannot be empty.' };
    }

    const parts = name.split('.');
    if (parts.length < 2) {
      return { isValid: false, error: 'File must have a valid extension.' };
    }

    const ext = parts[parts.length - 1].toLowerCase();

    if (DANGEROUS_EXTENSIONS.has(ext)) {
      return {
        isValid: false,
        error: `Security Violation: Executable and script file extensions (.${ext}) are strictly prohibited.`,
      };
    }

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return {
        isValid: false,
        error: `Unsupported file extension (.${ext}). Allowed formats include PDF, Office documents, images, archives, code files, and text.`,
      };
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      return {
        isValid: false,
        error: `File size (${sizeMB} MB) exceeds maximum permitted threshold of 25 MB.`,
      };
    }

    let category: HomeworkAttachment['mimeCategory'] = 'other';
    if (ext === 'pdf') category = 'pdf';
    else if (['doc', 'docx', 'odt', 'rtf', 'txt', 'md'].includes(ext)) category = 'document';
    else if (['xls', 'xlsx', 'ods', 'csv'].includes(ext)) category = 'spreadsheet';
    else if (['ppt', 'pptx', 'odp'].includes(ext)) category = 'presentation';
    else if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(ext)) category = 'image';
    else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) category = 'archive';
    else if (['ts', 'tsx', 'js', 'py', 'java', 'c', 'cpp', 'html', 'css', 'json'].includes(ext)) category = 'text';

    return {
      isValid: true,
      category,
      extension: ext,
    };
  }

  public static validateAttachment(fileName: string, fileSize: number): {
    isValid: boolean;
    error?: string;
    category?: HomeworkAttachment['mimeCategory'];
    extension?: string;
  } {
    return this.validateFile({ name: fileName, size: fileSize });
  }

  public static validateResourceUrl(url: string): {
    isValid: boolean;
    error?: string;
    sanitizedUrl?: string;
  } {
    return this.validateResourceLink(url, 'Resource Link');
  }

  /**
   * Validates total attachments collection size
   */
  public static validateAttachmentsTotal(attachments: { size?: number; fileSize?: number }[]): {
    isValid: boolean;
    error?: string;
  } {
    const totalBytes = attachments.reduce((sum, a) => sum + (a.size || a.fileSize || 0), 0);
    if (totalBytes > MAX_TOTAL_SIZE_BYTES) {
      const totalMB = (totalBytes / (1024 * 1024)).toFixed(1);
      return {
        isValid: false,
        error: `Total attachments size (${totalMB} MB) exceeds maximum homework quota of 100 MB.`,
      };
    }
    return { isValid: true };
  }

  /**
   * Validates external resource link URL
   */
  public static validateResourceLink(url: string, title: string): {
    isValid: boolean;
    error?: string;
    sanitizedUrl?: string;
  } {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      return { isValid: false, error: 'Resource title cannot be empty.' };
    }

    const cleanUrl = url.trim();
    if (!cleanUrl) {
      return { isValid: false, error: 'URL cannot be empty.' };
    }

    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {
          isValid: false,
          error: 'Only secure HTTP and HTTPS protocols are permitted for resource links.',
        };
      }
      return {
        isValid: true,
        sanitizedUrl: parsed.toString(),
      };
    } catch {
      return {
        isValid: false,
        error: 'Invalid URL format. Please provide a complete URL including http:// or https://',
      };
    }
  }

  /**
   * Helper to format bytes into human-readable string
   */
  public static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}

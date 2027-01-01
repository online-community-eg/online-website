import { AppError } from "../security/errors.ts";

export const MAX_PDF_CV_BYTES = 5 * 1024 * 1024;
export const MAX_MULTIPART_BODY_BYTES = 6 * 1024 * 1024;

export interface ParsedCvFile {
  filename: string;
  mimeType: string;
  size: number;
  bytes: Uint8Array;
}

export function validatePdfFile(file: ParsedCvFile | null): ParsedCvFile {
  if (!file) {
    throw new AppError("INVALID_FILE", 422, "A PDF CV file is required.");
  }
  if (file.size === 0 || file.size > MAX_PDF_CV_BYTES || file.bytes.byteLength > MAX_PDF_CV_BYTES) {
    throw new AppError("INVALID_FILE", 422, "CV file must be a PDF no larger than 5 MB.");
  }
  if (!file.filename.toLowerCase().endsWith(".pdf")) {
    throw new AppError("INVALID_FILE", 422, "CV file must have a .pdf extension.");
  }
  if (file.mimeType && file.mimeType !== "application/pdf") {
    throw new AppError("INVALID_FILE", 422, "CV file MIME type must be application/pdf.");
  }
  const header = new TextDecoder("ascii").decode(file.bytes.slice(0, 5));
  if (header !== "%PDF-") {
    throw new AppError("INVALID_FILE", 422, "Uploaded file is not a valid PDF document.");
  }
  return file;
}

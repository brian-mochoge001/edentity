import { Platform } from 'react-native';

import { API_URL } from './config';
import { normalizeCapturedUri } from './images';
import type {
  DocumentCheckResponse,
  DocumentSide,
  DocumentType,
  ProcessKycResponse,
} from './types';

const TIMEOUT_MS = 90_000;
const CHECK_TIMEOUT_MS = 20_000;

interface ProcessKycParams {
  userId: string;
  documentType: DocumentType;
  documentFrontUri: string;
  documentBackUri: string;
  selfieUri: string;
}

interface CheckDocumentParams {
  documentType: DocumentType;
  side: DocumentSide;
  imageUri: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export class NetworkError extends Error {
  constructor(
    message = 'Could not reach the verification server. Check your connection and try again.'
  ) {
    super(message);
    this.name = 'NetworkError';
  }
}

async function appendImage(formData: FormData, field: string, uri: string) {
  const source = normalizeCapturedUri(uri);

  if (Platform.OS === 'web') {
    try {
      const response = await fetch(source);
      if (!response.ok) {
        throw new NetworkError('Could not read the captured image. Please retake it.');
      }
      const blob = await response.blob();
      formData.append(field, blob, `${field}.jpg`);
    } catch (error) {
      if (error instanceof NetworkError) throw error;
      throw new NetworkError('Could not read the captured image. Please retake it.');
    }
    return;
  }

  formData.append(
    field,
    { uri: source, name: `${field}.jpg`, type: 'image/jpeg' } as unknown as Blob
  );
}

function detailToMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const detail = (payload as { detail?: unknown }).detail;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object' && 'msg' in item) {
            return String((item as { msg?: unknown }).msg ?? '');
          }
          return '';
        })
        .filter(Boolean);
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }
  }
  return `Verification request failed (${status}). Please try again.`;
}

export const kycService = {
  /**
   * Send both document sides and the selfie in a single stateless call.
   *
   * The backend runs OCR + authenticity checks on the front and back, then
   * compares the photo on the front side against the selfie.
   */
  async process({
    userId,
    documentType,
    documentFrontUri,
    documentBackUri,
    selfieUri,
  }: ProcessKycParams): Promise<ProcessKycResponse> {
    const formData = new FormData();
    formData.append('user_id', userId);
    formData.append('document_type', documentType);
    await appendImage(formData, 'document_front', documentFrontUri);
    await appendImage(formData, 'document_back', documentBackUri);
    await appendImage(formData, 'selfie', selfieUri);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${API_URL}/kyc/process`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const text = await response.text();
      let payload: unknown = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = null;
        }
      }

      if (!response.ok) {
        throw new ApiError(detailToMessage(payload, response.status), response.status);
      }
      if (!payload || typeof payload !== 'object') {
        throw new ApiError('The server returned an empty verification result.', response.status);
      }

      return payload as ProcessKycResponse;
    } catch (error) {
      if (error instanceof ApiError || error instanceof NetworkError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new NetworkError('The verification timed out. Please try again.');
      }
      throw new NetworkError();
    } finally {
      clearTimeout(timeout);
    }
  },

  /**
   * Preflight one camera frame. The backend checks framing, focus, exposure,
   * OCR readability and (on the front) that the ID photo is visible.
   */
  async checkDocument({
    documentType,
    side,
    imageUri,
  }: CheckDocumentParams): Promise<DocumentCheckResponse> {
    const formData = new FormData();
    formData.append('document_type', documentType);
    formData.append('side', side);
    await appendImage(formData, 'image', imageUri);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_URL}/kyc/document/check`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const text = await response.text();
      let payload: unknown = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = null;
        }
      }

      if (!response.ok) {
        throw new ApiError(detailToMessage(payload, response.status), response.status);
      }
      if (!payload || typeof payload !== 'object') {
        throw new ApiError('The scanner returned an empty response.', response.status);
      }

      return payload as DocumentCheckResponse;
    } catch (error) {
      if (error instanceof ApiError || error instanceof NetworkError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new NetworkError('The scanner timed out. Hold steady and try again.');
      }
      throw new NetworkError(
        'Could not reach the scanner. Check the connection and try again.'
      );
    } finally {
      clearTimeout(timeout);
    }
  },
};

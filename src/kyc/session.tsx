import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { DocumentType, KycResult } from './types';

interface KycSessionValue {
  userId: string;
  documentType: DocumentType;
  documentFrontUri: string | null;
  documentBackUri: string | null;
  selfieUri: string | null;
  result: KycResult | null;
  streamed: boolean;
  streamError: string | null;
  setDocument: (type: DocumentType, frontUri: string, backUri: string) => void;
  setSelfie: (uri: string) => void;
  setResult: (result: KycResult, streamed: boolean, streamError: string | null) => void;
  reset: () => void;
}

const KycSessionContext = createContext<KycSessionValue | null>(null);

function createUserId() {
  return `user_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KycProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState(createUserId);
  const [documentType, setDocumentType] = useState<DocumentType>('ID_CARD');
  const [documentFrontUri, setDocumentFrontUri] = useState<string | null>(null);
  const [documentBackUri, setDocumentBackUri] = useState<string | null>(null);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [result, setResultState] = useState<KycResult | null>(null);
  const [streamed, setStreamed] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const setDocument = useCallback(
    (type: DocumentType, frontUri: string, backUri: string) => {
      setDocumentType(type);
      setDocumentFrontUri(frontUri);
      setDocumentBackUri(backUri);
      setSelfieUri(null);
      setResultState(null);
      setStreamed(false);
      setStreamError(null);
    },
    []
  );

  const setSelfie = useCallback((uri: string) => {
    setSelfieUri(uri);
    setResultState(null);
    setStreamed(false);
    setStreamError(null);
  }, []);

  const setResult = useCallback(
    (nextResult: KycResult, nextStreamed: boolean, nextStreamError: string | null) => {
      setResultState(nextResult);
      setStreamed(nextStreamed);
      setStreamError(nextStreamError);
    },
    []
  );

  const reset = useCallback(() => {
    setUserId(createUserId());
    setDocumentType('ID_CARD');
    setDocumentFrontUri(null);
    setDocumentBackUri(null);
    setSelfieUri(null);
    setResultState(null);
    setStreamed(false);
    setStreamError(null);
  }, []);

  const value = useMemo<KycSessionValue>(
    () => ({
      userId,
      documentType,
      documentFrontUri,
      documentBackUri,
      selfieUri,
      result,
      streamed,
      streamError,
      setDocument,
      setSelfie,
      setResult,
      reset,
    }),
    [
      userId,
      documentType,
      documentFrontUri,
      documentBackUri,
      selfieUri,
      result,
      streamed,
      streamError,
      setDocument,
      setSelfie,
      setResult,
      reset,
    ]
  );

  return <KycSessionContext.Provider value={value}>{children}</KycSessionContext.Provider>;
}

export function useKyc(): KycSessionValue {
  const value = useContext(KycSessionContext);
  if (!value) {
    throw new Error('useKyc must be used inside a KycProvider.');
  }
  return value;
}

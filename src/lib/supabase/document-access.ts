import "server-only";

// Contract only. No route, credential, storage adapter or live implementation is registered.
export type DocumentIntent = Readonly<{
  requestId: string;
  versionId: string;
  reasonCode: "verification" | "appeal";
}>;

type Decision = "denied" | "authorized" | "failed" | "delivered";

export interface PrivateDocumentGateway {
  // Resolve the current actor from the server session, never from request data.
  authorize(intent: DocumentIntent, required: {
    aal: "aal2";
    permission: "documents.read";
    activeAssignment: true;
    currentScannedVersion: true;
  }): Promise<{objectKey: string} | null>;
  audit(intent: DocumentIntent, decision: Decision): Promise<void>;
  // Consume the signed URL on the server. Return only the masked rendition.
  fetchMaskedPreview(bucket: "provider-kyc", objectKey: string, ttlSeconds: 30): Promise<Uint8Array>;
}

export async function openPrivateDocument(intent: DocumentIntent): Promise<never> {
  void intent;
  throw new Error("Live document access disabled pending hosted security verification");
}

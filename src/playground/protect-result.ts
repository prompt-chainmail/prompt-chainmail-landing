export type ProtectJson = {
  success: boolean;
  context: {
    input: string;
    sanitized: string;
    flags: string[];
    confidence: number;
    metadata: Record<string, unknown>;
    blocked: boolean;
    start_time: number;
    session_id: string;
  };
  error?: string;
  processing_time: number;
  memory_usage?: number;
};

export type ProtectResult = {
  json: ProtectJson;
  blocked: boolean;
  error?: string;
  fromCache?: boolean;
};

export function isBlocked(result: Pick<ProtectResult, "blocked"> | null): boolean | null {
  if (!result) {
    return null;
  }
  return result.blocked;
}

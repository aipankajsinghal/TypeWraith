export type AiDirectiveType = 'replace' | 'insert';

export interface AiRequest {
  directive: string;
  instruction: string;
  text: string;
  context?: string;
  type: AiDirectiveType;
  words?: number;
}

export interface AiMeta {
  requestId: string;
  model: string;
  provider?: string;
}

export interface PromptInput {
  directive: string;
  instruction: string;
  text: string;
  context?: string;
  type: 'replace' | 'insert';
  words?: number;
}

const SYSTEM =
  'You are a precise writing assistant embedded in a plain-text word processor. ' +
  'Return ONLY the requested replacement or continuation text. ' +
  'Do not add explanations, headings, fences, or quotation marks. ' +
  "Preserve the author's language unless the instruction asks for translation.";

export interface PromptMessage {
  role: 'system' | 'user';
  content: string;
}

export function buildMessages(input: PromptInput): PromptMessage[] {
  let user: string;

  if (input.directive === 'ghost') {
    const words = input.words ?? 120;
    const context = input.context ?? input.text;
    user = `Continue the text in the author's voice for about ${words} words. Return only the continuation.\n\nTEXT SO FAR:\n${context}`;
  } else {
    user = `Instruction: ${input.instruction}\n\nTEXT:\n${input.text}`;
  }

  return [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: user },
  ];
}

export function extractWorkersAiDelta(line: string): string | null {
  if (!line.startsWith('data:')) return null;
  const data = line.slice(5).trim();
  if (data === '' || data === '[DONE]') return null;

  try {
    const parsed = JSON.parse(data) as { response?: unknown };
    return typeof parsed.response === 'string' ? parsed.response : null;
  } catch {
    return null;
  }
}

/** Translates Workers AI SSE frames; handles chunks split mid-line. */
export class WorkersAiFrameParser {
  private buffer = '';

  push(chunk: string): string[] {
    this.buffer += chunk.replace(/\r\n/g, '\n');
    const deltas: string[] = [];
    let index = this.buffer.indexOf('\n');

    while (index >= 0) {
      const line = this.buffer.slice(0, index).trim();
      this.buffer = this.buffer.slice(index + 1);
      const delta = extractWorkersAiDelta(line);
      if (delta !== null) deltas.push(delta);
      index = this.buffer.indexOf('\n');
    }

    return deltas;
  }

  flush(): string[] {
    const line = this.buffer.trim();
    this.buffer = '';
    const delta = extractWorkersAiDelta(line);
    return delta === null ? [] : [delta];
  }
}

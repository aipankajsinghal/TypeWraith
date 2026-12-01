/** Translates Workers AI SSE frames; handles chunks split mid-line. */
export class WorkersAiFrameParser {
  private buffer = '';
  complete = false;

  push(chunk: string): string[] {
    this.buffer += chunk;
    const deltas: string[] = [];
    let index = this.buffer.indexOf('\n');

    while (index >= 0) {
      const line = this.buffer.slice(0, index).trim();
      this.buffer = this.buffer.slice(index + 1);
      if (line.startsWith('event:') && line.slice(6).trim() === 'error')
        throw new Error('Provider emitted an error event');
      if (line.startsWith('data:')) {
        const data = line.slice(5).trim();
        if (data === '[DONE]') {
          this.complete = true;
          break;
        }
        if (data) {
          const frame = JSON.parse(data) as {
            response?: unknown;
            error?: unknown;
            finish_reason?: string;
          };
          if (
            !frame ||
            typeof frame !== 'object' ||
            Array.isArray(frame) ||
            'error' in frame ||
            (frame.finish_reason && frame.finish_reason !== 'stop')
          ) {
            throw new Error('Provider did not finish successfully');
          }
          if (typeof frame.response === 'string') deltas.push(frame.response);
        }
      }
      index = this.buffer.indexOf('\n');
    }

    return deltas;
  }
}

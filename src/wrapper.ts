import { ContextExtractor } from './context-extractor.js';
import { formatContext } from './formatter.js';
import type { TypeScriptMCPClient } from './mcp-client.js';

export class ContextInjector {
  private extractor: ContextExtractor;

  constructor(client: TypeScriptMCPClient) {
    this.extractor = new ContextExtractor(client);
  }

  async process(input: string): Promise<{ role: string; content: string }> {
    const result = await this.extractor.collectContext(input);

    if (!result.needsMCP) {
      return { role: 'user', content: input };
    }

    const context = formatContext(result);
    return {
      role: 'user',
      content: `${context}\n\n質問: ${input}`,
    };
  }
}

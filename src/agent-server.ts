import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ContextInjector } from './wrapper.js';
import { TSDirectClient } from './ts-direct-client.js';

async function main() {
  const client = new TSDirectClient();
  const injector = new ContextInjector(client);

  const server = new McpServer({
    name: 'typescript-agent',
    version: '0.1.0',
  });

  server.registerTool('collectContext', {
    description: 'ユーザー入力に応じてTypeScriptのコンテキストを自動収集する',
    inputSchema: {
      input: z.string().describe('ユーザーの質問や指示'),
    },
  }, async ({ input }) => {
    const result = await injector.process(input);
    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();

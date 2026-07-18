import { TSDirectClient } from './ts-direct-client.js';
import { ContextInjector } from './wrapper.js';

const client = new TSDirectClient();
const injector = new ContextInjector(client);

const input = process.argv.slice(2).join(' ').trim();
if (!input) {
  console.error('Usage: node dist/cli.js <question>');
  process.exit(1);
}

const result = await injector.process(input);
console.log(result.content);

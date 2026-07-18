import type {
  SymbolInfo,
  ExtractorOptions,
  ContextResult,
  DefinitionResult,
} from './types.js';
import { DEFAULT_EXTRACTOR_OPTIONS } from './types.js';
import { SymbolCache } from './cache.js';
import type { TypeScriptMCPClient } from './mcp-client.js';
import { extractSymbols } from './symbol-extractor.js';

export class ContextExtractor {
  private cache: SymbolCache;
  private client: TypeScriptMCPClient;
  private options: ExtractorOptions;
  private visited = new Set<string>();

  constructor(client: TypeScriptMCPClient, options?: Partial<ExtractorOptions>) {
    this.client = client;
    this.options = { ...DEFAULT_EXTRACTOR_OPTIONS, ...options };
    this.cache = new SymbolCache();
  }

  async collectContext(userInput: string): Promise<ContextResult> {
    const symbols = extractSymbols(userInput);

    if (symbols.length === 0) {
      return { needsMCP: false, symbols: [], errors: [] };
    }

    const existsInProject = await this.symbolExistsInProject(symbols);
    if (!existsInProject) {
      return { needsMCP: false, symbols: [], errors: [] };
    }

    const errors: string[] = [];
    const symbolInfos: SymbolInfo[] = [];

    for (const symbol of symbols) {
      try {
        const info = await this.collectSymbol(symbol, 0);
        symbolInfos.push(info);
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }

    return { needsMCP: true, symbols: symbolInfos, errors };
  }

  private async symbolExistsInProject(symbols: string[]): Promise<boolean> {
    for (const symbol of symbols) {
      const result = await this.client.getDefinition(symbol);
      if (result.success && result.data) {
        return true;
      }
    }
    return false;
  }

  private async collectSymbol(name: string, depth: number): Promise<SymbolInfo> {
    if (this.cache.has(name)) {
      return this.cache.get(name)!;
    }

    if (this.visited.has(name) || depth > this.options.maxDepth) {
      return { name, definition: null, types: [], references: [], diagnostics: [], errors: [] };
    }

    this.visited.add(name);

    const info: SymbolInfo = {
      name,
      definition: null,
      types: [],
      references: [],
      diagnostics: [],
      errors: [],
    };

    const defResult = await this.client.getDefinition(name);
    if (defResult.success && defResult.data) {
      info.definition = defResult.data;
      await this.collectTypes(info, depth);
      if (this.options.includeDiagnostics && defResult.data.filePath) {
        await this.collectDiagnostics(info, defResult.data.filePath);
      }
    } else if (defResult.error) {
      info.errors.push(defResult.error);
    }

    if (this.options.includeReferences) {
      const refResult = await this.client.findReferences(name);
      if (refResult.success && refResult.data) {
        info.references = refResult.data;
      }
    }

    this.cache.set(name, info);
    return info;
  }

  private async collectTypes(info: SymbolInfo, depth: number): Promise<void> {
    if (!info.definition) return;

    const typeNames = this.extractTypeNames(info.definition);
    for (const typeName of typeNames) {
      if (this.cache.has(typeName)) {
        continue;
      }

      const result = await this.client.getType(typeName);
      if (result.success && result.data) {
        info.types.push(result.data);

        if (depth < this.options.maxDepth) {
          await this.collectSymbol(typeName, depth + 1);
        }
      }
    }
  }

  private async collectDiagnostics(info: SymbolInfo, filePath: string): Promise<void> {
    const result = await this.client.getDiagnostics(filePath);
    if (result.success && result.data) {
      info.diagnostics = result.data;
    }
  }

  private extractTypeNames(definition: DefinitionResult): string[] {
    const types = new Set<string>();
    const code = definition.sourceCode;

    const patterns = [
      /:\s*([A-Z][a-zA-Z0-9_$]*)/g,
      /implements\s+([A-Z][a-zA-Z0-9_$]*)/g,
      /extends\s+([A-Z][a-zA-Z0-9_$]*)/g,
    ];

    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(code)) !== null) {
        types.add(match[1]);
      }
    }

    return Array.from(types);
  }
}

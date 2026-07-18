import type { SymbolInfo } from './types.js';

export class SymbolCache {
  private cache = new Map<string, SymbolInfo>();

  has(name: string): boolean {
    return this.cache.has(name);
  }

  get(name: string): SymbolInfo | undefined {
    return this.cache.get(name);
  }

  set(name: string, info: SymbolInfo): void {
    this.cache.set(name, info);
  }

  clear(): void {
    this.cache.clear();
  }
}

# TypeScript Context Extractor

TypeScriptプロジェクトの型情報を自動収集し、LLMへ強制的にコンテキストを注入するツールです。

```
LSP（正確・重い）
  │
TypeScript Context Extractor（← ここ）
  │
grep（軽い・不正確）
```

## 概要

LLMにTypeScriptのコード修正を依頼すると、型情報を推測して回答することがあります。
このツールは、LLMの**前段**でプロジェクトの型情報を自動収集し、入力を書き換えることで推測を防ぎます。

```bash
# 型情報が自動注入される
$ node dist/cli.js "createUserを修正して"
# TypeScript Context
## createUser
### Definition
function createUser(repo: UserRepository, input: CreateUserInput): Promise<User>
### Types
#### CreateUserInput (interface)
export interface CreateUserInput { name: string; email: string; role?: 'admin' | 'member'; }

質問: createUserを修正して

# 関係ない質問 → 素通り
$ node dist/cli.js "今日の天気は？"
今日の天気は？
```

## 仕組み

```
入力 → シンボル抽出 → プロジェクト存在確認 → 型情報収集 → コンテキスト注入 → LLMへ
```

| ステップ | 処理 |
|---|---|
| シンボル抽出 | 日本語入力からTypeScriptシンボルを抽出（例: "createUserを修正して" → "createUser"） |
| 存在確認 | シンボルがプロジェクトに実在するか確認。存在しない場合はスルー |
| 型情報収集 | TypeScript Compiler APIで定義・型を取得。関連型は再帰的に depth=2 まで探索 |
| コンテキスト注入 | 収集した情報をLLMへの入力の先頭に強制追加 |

## 使い方

```bash
# インストール
npm install

# ビルド
npm run build

# CLIで使う（プロジェクトのルートで実行）
cd /path/to/your/project
node /path/to/typescript-context-extractor/dist/cli.js "createUserを修正して"

# opencodeにパイプ
node dist/cli.js "createUserを修正して" | opencode
```

## MCPサーバーとして使う

opencode用のMCPサーバーとしても利用できます。

```json
{
  "mcp": {
    "typescript-context-extractor": {
      "type": "local",
      "command": ["node", "dist/agent-server.js"],
      "enabled": true
    }
  }
}
```

## 設計

### Read と Execute の分離

| コンポーネント | 責務 |
|---|---|
| Context Extractor | プロジェクト情報を取得するだけ |
| LLM | コード編集や回答を担当 |

Context Extractorは副作用を持たない情報取得コンポーネントです。

### アーキテクチャ

```
src/
├── cli.ts               # CLIエントリーポイント
├── context-extractor.ts # コンテキスト収集の本体
├── wrapper.ts           # コンテキスト注入ラッパー
├── formatter.ts         # LLM向けフォーマット
├── ts-direct-client.ts  # TypeScript Compiler API クライアント
├── symbol-extractor.ts  # シンボル抽出
├── mcp-client.ts        # MCPクライアントインターフェース
├── cache.ts             # キャッシュ
├── types.ts             # 型定義
├── index.ts             # エクスポート
└── agent-server.ts      # MCPサーバー
```

## 要件

- Node.js 18+
- TypeScript 5.4+
- 対象プロジェクトに `tsconfig.json` が必要

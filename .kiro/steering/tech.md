# Technology Stack

## Architecture

フロントエンドのみの単一ページWebアプリ。ゲームロジックはクライアント内で完結し、永続化・バックエンドAPIは持たない。

## Core Technologies

- **Language**: TypeScript（strict 想定）
- **Build**: Vite
- **Runtime**: ブラウザ（ES modules）

## Key Libraries

- テスト: Vitest（ユニット・統合）、画面描画テストには Playwright を利用する方針（プロジェクトルール）
- ゲームロジックはフレームワークに依存しない純粋なモジュールとして実装可能

## Development Standards

### Type Safety
- TypeScript を strict で使用
- 型で契約を明示し、`any` を避ける

### Code Quality
- プロジェクトの ESLint / Prettier 等のルールに従う

### Testing
- ドメイン・CPU戦略・UI に単体テストを用意
- 画面描画のある機能には Playwright によるテストを用意（開発完了受け入れルール）

## Development Environment

### Required Tools
- Node.js（プロジェクトで指定するバージョン）
- npm または pnpm

### Common Commands
```bash
# 開発: npm run dev または vite
# ビルド: npm run build または tsc && vite build
# テスト: npm run test または vitest run
```

## Key Technical Decisions

- ゲーム状態はブラウザメモリのみで保持し、リロードでリセットする前提
- ドメイン層（カード・デッキ・役判定・GameEngine・CpuStrategy）は UI から分離し、テストしやすくする
- 仕様にない機能（永続化・マルチプレイ・課金等）は考慮しない

---
_Document standards and patterns, not every dependency_

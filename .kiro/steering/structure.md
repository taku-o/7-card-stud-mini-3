# Project Structure

## Organization Philosophy

ドメインとUIを分離する構成。ゲームルール・状態遷移・CPU戦略はドメイン層に集約し、表示と入力はUI層が担当する。

## Directory Patterns

### ドメイン層（Domain）
**Location**: `src/domain/`  
**Purpose**: カード・デッキ・役判定・ゲーム状態・ラウンド進行・CPU戦略・統計など、ゲームロジック全般  
**Example**: `card.ts`, `deck.ts`, `gameState.ts`, `handEvaluator.ts`, `gameEngine.ts`, `cpuStrategy.ts`, `statsTracker.ts`

- フレームワークやDOMに依存しない純粋な関数・型・クラスとする
- GameEngine がラウンド開始・プレイヤーアクション・CPU連携・ショーダウンを一括管理する窓口

### UI層（Presentation）
**Location**: `src/ui/`  
**Purpose**: 画面レンダリング、ユーザー入力、GameEngine との橋渡し  
**Example**: `gameView.ts`, `gameController.ts`, `cardRenderer.ts`, `styles.css`

- ドメインの型（GameState 等）を参照し、イベント時に GameEngine を呼び出して状態を更新・再描画する

### エントリ
**Location**: `src/main.ts`  
**Purpose**: アプリ起動時にUIをマウントし、初期ゲーム状態を表示する

## Naming Conventions

- **ファイル**: キャメルケースまたはケバブ（例: `gameState.ts`, `game-engine.ts`）。プロジェクト内で統一すること
- **型・クラス**: PascalCase（例: `GameState`, `HandEvaluator`）
- **関数・変数**: キャメルケース

## Import Organization

- ドメイン同士は相対パス（`./gameState`）またはエイリアスで参照
- UI からドメインを参照する際は `../domain/...` または `@/domain/...` などのエイリアスを利用可能

**Path Aliases**（使用する場合）:
- `@/`: `src/` にマッピングすることを推奨

## Code Organization Principles

- ドメイン層は UI を import しない
- GameEngine ↔ CpuStrategy、GameEngine ↔ HandEvaluator / StatsTracker のように、依存はドメイン内で完結させる
- 新規ファイルは上記の「ドメイン / UI / エントリ」のどれに属するかを明確にして配置する

---
_Document patterns, not file trees. New files following patterns shouldn't require updates_

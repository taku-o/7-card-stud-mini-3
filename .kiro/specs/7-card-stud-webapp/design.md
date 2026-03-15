# Design Document: 7-card-stud-webapp

## Overview

本機能は、7カードスタッドポーカー（人間2枚・CPUディーラー5枚配り＋共通ボード5枚）をブラウザ上で人間対CPUの1対1でプレイできるWebアプリを提供する。プレイヤーはルールの理解・戦略の検討・娯楽として利用できる。

**Users**: ポーカーに興味のある個人。学習・暇つぶし・軽いトレーニングを想定。

**Impact**: 新規アプリとして、単一ページでカード配布・ベッティング・ショーダウン・統計表示まで完結するゲーム体験を提供する。

### Goals

- 人間2枚・CPU5枚・共通ボード5枚の配布と、5カード役による勝敗判定を実現する。
- プレイヤーがベット／コール／フォールドを直感的に操作できるUIを提供する。
- CPUが手札・ボードに基づく簡易戦略で振る舞い、単体テストでパラメータを切り替え可能にする。
- 単一ページで複数ラウンドを連続プレイし、統計を表示する。リロードでリセットする前提を明示する。
- UIをApple公式アプリに近いクリーンなデザイン言語に寄せる。

### Non-Goals

- オンライン対人戦・マルチプレイ・リアルタイム通信。
- チップ・戦績のサーバ永続化・アカウント管理。
- 課金・広告・tip 機能。
- 機械学習等による高度なCPU戦略。

---

## Architecture

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  subgraph UI
    GameView[GameView]
    GameController[GameController]
    CardRenderer[CardRenderer]
  end
  subgraph Domain
    GameEngine[GameEngine]
    HandEvaluator[HandEvaluator]
    CpuStrategy[CpuStrategy]
    StatsTracker[StatsTracker]
    Deck[Deck]
    GameState[GameState]
  end
  GameView --> GameController
  GameController --> GameEngine
  GameController --> CardRenderer
  GameEngine --> Deck
  GameEngine --> HandEvaluator
  GameEngine --> CpuStrategy
  GameEngine --> StatsTracker
  GameEngine --> GameState
```

**Architecture Integration**:

- **Selected pattern**: ドメイン層とUI層の2層。ゲームロジックはドメインに集約し、表示と入力はUIが担当する。
- **Domain boundaries**: ドメイン層は Deck / GameState / HandEvaluator / GameEngine / CpuStrategy / StatsTracker。UI層は GameView / GameController / CardRenderer。ドメインはUIに依存しない。
- **Existing patterns preserved**: ステアリングの「GameEngine が窓口」「ドメインは DOM に依存しない」を維持。
- **New components rationale**: GameEngine がラウンド開始・配布・ベッティング・CPU連携・ショーダウンを一括管理。CpuStrategy は手札・ボード・オプションからアクションを返す。StatsTracker はラウンド結果を集計する。
- **Steering compliance**: product.md / tech.md / structure.md の技術スタックとディレクトリ方針に準拠する。

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend | TypeScript (strict), Vite | ビルド・型安全なゲームロジックとUI | ステアリング準拠 |
| UI | ブラウザ DOM / 任意で軽量フレームワーク | GameView の描画・イベント | 永続化なし |
| Data / Storage | メモリのみ | GameState・StatsTracker はランタイムのみ保持、リロードで消去 | 要件4.4 |
| Infrastructure | 静的ホスティング想定 | 単一ページ配信 | 本設計では詳細なし |

---

## System Flows

### 1ラウンドの進行フロー

```mermaid
sequenceDiagram
  participant User
  participant GameView
  participant GameController
  participant GameEngine
  participant CpuStrategy
  User->>GameView: 新規ゲーム開始
  GameView->>GameController: startNewRound
  GameController->>GameEngine: startNewRound
  GameEngine->>GameEngine: デッキ初期化・配布 人間2 CPU5 ボード5
  GameEngine-->>GameController: GameState
  GameController-->>GameView: 描画更新
  loop ベッティング
    User->>GameView: ベット or コール or フォールド
    GameView->>GameController: playerAction
    GameController->>GameEngine: playerAction
    alt フォールド
      GameEngine-->>GameController: ラウンド終了 勝者CPU
    else 継続
      GameEngine->>CpuStrategy: decideAction
      CpuStrategy-->>GameEngine: アクション
      GameEngine->>GameEngine: ポット・スタック更新
      GameEngine-->>GameController: GameState
    end
    GameController-->>GameView: 描画更新
  end
  GameEngine->>GameEngine: ショーダウン HandEvaluator
  GameEngine->>GameEngine: StatsTracker 更新
  GameEngine-->>GameController: RoundResult 含む GameState
  GameController-->>GameView: 結果表示・統計更新
```

- 配布は「人間2枚 → CPU5枚 → ボード5枚」の順。ベッティングは要件に合わせて1ラウンド以上（詳細は実装でストリート数を定義）。
- フォールド時は即時ラウンド終了。通常終了時はショーダウンで HandEvaluator を呼び、StatsTracker に結果を渡す。

---

## Requirements Traceability

| Req ID | Summary | Components | Interfaces | Flows |
|--------|---------|------------|------------|-------|
| 1.1–1.3 | カード配布・デッキ・ストリート・手札管理 | GameEngine, Deck, GameState | startNewRound, GameState | 配布・状態更新 |
| 1.4 | ショーダウン・役判定 | GameEngine, HandEvaluator | evaluate, compare | ショーダウン |
| 1.5–1.6 | 画面表示・ラウンド終了表示 | GameView, CardRenderer, GameController | GameState → DOM | 描画 |
| 2.1–2.5 | アクションボタン・有効化・即時反映・フォールド時終了 | GameView, GameController, GameEngine | playerAction, GameState | ベッティング |
| 3.1–3.5 | CPU決定・思考中表示・結果表示・パラメータ化・極端挙動回避 | CpuStrategy, GameEngine, GameView | decideAction, 遅延表示 | CPU思考フロー |
| 4.1–4.5 | 単一ページ・チップ引き継ぎ・統計・リロード明示・付加機能なし | GameView, GameController, StatsTracker | startNewRound, 統計表示 | セッション |
| 5.1–5.3 | Apple風レイアウト・一貫スタイル・視認性 | GameView, CardRenderer, styles | CSS・コンポーネントスタイル | UI |

---

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| GameEngine | Domain | ラウンド進行・配布・ベット・ショーダウン一元管理 | 1.1–1.6, 2.x, 3.x, 4.1–4.2 | Deck, GameState, HandEvaluator, CpuStrategy, StatsTracker (P0) | Service, State |
| Deck | Domain | 52枚の初期化・シャッフル・カード取り出し | 1.1, 1.2 | なし | Service |
| GameState | Domain | 手札・ボード・ポット・スタック・ストリート・結果 | 1.2–1.6, 2.x, 4.x | なし | State |
| HandEvaluator | Domain | 5カード役の判定・比較 | 1.4 | なし | Service |
| CpuStrategy | Domain | 手札・ボード・オプションからアクション決定 | 3.1, 3.4, 3.5 | GameState (read) (P0) | Service |
| StatsTracker | Domain | ゲーム数・勝敗・勝率の集計 | 4.3 | なし | Service, State |
| GameController | UI | GameEngine 呼び出し・状態を View に渡す | 2.x, 3.2, 4.x | GameEngine (P0), GameView (P0) | Service |
| GameView | UI | レイアウト・ボタン・カード・統計・リロード説明の表示 | 1.5–1.6, 2.x, 3.2–3.3, 4.x, 5.x | GameController (P0), CardRenderer (P1) | State |
| CardRenderer | UI | カード・手札・ボードの描画 | 1.5, 5.2 | なし | Service |

---

### Domain Layer

#### GameEngine

| Field | Detail |
|-------|--------|
| Intent | 1ラウンドの配布・ベッティング・CPU連携・ショーダウンを一元的に管理する。 |
| Requirements | 1.1–1.6, 2.1–2.5, 3.1, 3.4, 4.1–4.2 |

**Responsibilities & Constraints**

- デッキの初期化・シャッフルと、人間2枚・CPU5枚・ボード5枚の配布を行う。
- プレイヤーアクション（ベット／コール／フォールド）を受け取り、ポット・スタックを更新する。フォールド時は即時ラウンド終了。
- プレイヤーアクション後に CpuStrategy を呼び出し、CPUのアクションを反映する。
- ストリート終了条件に達したらショーダウンし、HandEvaluator で勝者を判定し、StatsTracker を更新する。
- ドメイン層は DOM に依存しない。

**Dependencies**

- Inbound: GameController（ユーザー操作のトリガー）(P0)
- Outbound: Deck, GameState, HandEvaluator, CpuStrategy, StatsTracker (P0)

**Contracts**: Service [x], State [x]

##### Service Interface（イメージ）

```typescript
interface GameEngineService {
  startNewRound(config: RoundConfig): GameState;
  playerAction(action: PlayerAction): GameState;
  getCurrentState(): GameState;
}
```

- Preconditions: ラウンド開始前に `startNewRound` が呼ばれていること。`playerAction` は現在ストリートで有効なアクションのみ。
- Postconditions: 各呼び出し後、`GameState` が一貫して更新される。フォールド時は `roundEnded` 相当の状態になる。

---

#### Deck

| Field | Detail |
|-------|--------|
| Intent | 52枚デッキの生成・シャッフル・カードの取り出し。 |
| Requirements | 1.1, 1.2 |

**Responsibilities & Constraints**

- 標準52枚のデッキを生成し、シャッフルする。配布時は指定枚数を上から取り出し、デッキ残数を返すか状態に反映する。

**Dependencies**

- Inbound: GameEngine (P0)
- Outbound: なし

**Contracts**: Service [x]

---

#### GameState

| Field | Detail |
|-------|--------|
| Intent | 現在の手札・ボード・ポット・スタック・ストリート・ラウンド結果を保持する型。 |
| Requirements | 1.2, 1.3, 1.5–1.6, 2.4, 4.3 |

**Responsibilities & Constraints**

- 人間の手札（2枚）、CPUの手札（5枚）、ボード（5枚）、ポット、各スタック、現在ストリート、残りカード数、ラウンド結果（勝者・役・チップ変動）を保持する。イミュータブルまたは単一ソースで更新する。

**Dependencies**

- Inbound: GameEngine が唯一の更新元 (P0)
- Outbound: なし

**Contracts**: State [x]

---

#### HandEvaluator

| Field | Detail |
|-------|--------|
| Intent | 5カード役の判定と、2つの手の強さ比較。 |
| Requirements | 1.4 |

**Responsibilities & Constraints**

- 人間側は手札2枚＋ボード5枚からベスト5枚を選び、CPU側は手札5枚＋ボード5枚からベスト5枚を選ぶ。同一の5カード役ランキングで比較する。

**Dependencies**

- Inbound: GameEngine (P0)
- Outbound: なし

**Contracts**: Service [x]

##### Service Interface（イメージ）

```typescript
interface HandEvaluatorService {
  evaluate(cards: Card[]): HandRankResult;
  compare(a: Card[], b: Card[]): number; // -1, 0, 1
}
```

---

#### CpuStrategy

| Field | Detail |
|-------|--------|
| Intent | 現在の GameState とオプションから、CPUのアクション（ベット／コール／フォールド）を決定する。 |
| Requirements | 3.1, 3.4, 3.5 |

**Responsibilities & Constraints**

- 手札の強さ・ボード・ポット・ストリートを入力とし、ランダム性を交えつつアクションを返す。タイト／ルース等のパラメータを持ち、テストで差し替え可能にする。常にコールまたは常にフォールドに偏らないようチューニングする。

**Dependencies**

- Inbound: GameEngine (P0)
- Outbound: GameState（読み取りのみ）(P0)

**Contracts**: Service [x]

##### Service Interface（イメージ）

```typescript
interface CpuStrategyService {
  decideAction(state: GameState, options: CpuStrategyOptions): PlayerAction;
}
```

---

#### StatsTracker

| Field | Detail |
|-------|--------|
| Intent | ラウンド終了ごとに勝敗・チップ変動を記録し、ゲーム数・勝利数・敗北数・勝率を提供する。 |
| Requirements | 4.3 |

**Responsibilities & Constraints**

- 永続化しない。リロードでリセットされる前提。`recordRoundResult(result: RoundResult): void` と `getStats(): Stats` 相当のインターフェースを想定。

**Dependencies**

- Inbound: GameEngine (P0)
- Outbound: なし

**Contracts**: Service [x], State [x]

---

### UI Layer

#### GameController

| Field | Detail |
|-------|--------|
| Intent | ユーザー操作を GameEngine に渡し、返却された GameState を GameView に渡す。CPU思考の遅延表示を制御する。 |
| Requirements | 2.x, 3.2, 4.x |

**Responsibilities & Constraints**

- ボタンクリック等で `GameEngine.playerAction` を呼ぶ。CPUターンでは一定時間「CPU思考中…」を表示してから CpuStrategy の結果を反映する（遅延はUI責務）。取得した GameState で GameView を更新する。

**Dependencies**

- Inbound: GameView（イベント）(P0)
- Outbound: GameEngine (P0), GameView（状態渡し）(P0)

**Contracts**: Service [x]

**Implementation Notes**

- CPU思考の遅延は定数または設定で変更可能にし、テストでは0または即時で実行できるようにする。

---

#### GameView

| Field | Detail |
|-------|--------|
| Intent | ゲーム画面のレイアウト・カード表示・アクションボタン・統計パネル・リロード説明を描画する。 |
| Requirements | 1.5–1.6, 2.1–2.2, 3.2–3.3, 4.1, 4.3–4.5, 5.1–5.3 |

**Responsibilities & Constraints**

- GameController から受け取った GameState に基づき、カード・ポット・スタック・ストリート・勝者・役・統計を表示する。選択可能なアクションのみボタンを有効化する。リロードでデータが消える旨の説明テキストを表示する。Apple風として、クリーンなレイアウト・余白・読みやすいタイポグラフィ・角丸・控えめなシャドウを適用する。

**Dependencies**

- Inbound: GameController（状態・イベント）(P0)
- Outbound: CardRenderer (P1)

**Contracts**: State [x]

**Implementation Notes**

- スタイルは変数（フォント・余白・角丸・シャドウ）で一元管理し、5.1–5.3 に沿う。

---

#### CardRenderer

| Field | Detail |
|-------|--------|
| Intent | カード1枚または手札・ボードのDOM描画を行う。 |
| Requirements | 1.5, 5.2 |

**Responsibilities & Constraints**

- カードのスート・ランクを視覚的に表示する。角丸・シャドウ等は GameView のスタイル方針に合わせる。

**Dependencies**

- Inbound: GameView (P1)
- Outbound: なし

**Contracts**: Service [x]

---

## Data Models

### Domain Model

- **Aggregates**: 1ラウンドを GameEngine が集約。Deck / GameState はその内側のエンティティ・値オブジェクト。
- **Entities / Value Objects**: Card（suit, rank）、Hand（Card[]）、RoundConfig（初期チップ等）、RoundResult（勝者、役、チップ変動）、Stats（ゲーム数、勝利数、敗北数、勝率）。
- **Invariants**: 人間の手札は2枚、CPUの手札は5枚、ボードは5枚。ポットと各スタックの合計は保存される。役比較は HandEvaluator の同一ルールに従う。

### Logical Data Model

- **GameState**: playerHand: Card[2], cpuHand: Card[5], boardCards: Card[5], pot: number, playerStack: number, cpuStack: number, currentStreet: Street, deckRemaining: number, roundResult?: RoundResult, isRoundEnded: boolean。
- **RoundResult**: winner: 'player' | 'cpu' | 'fold', handDescription: string, chipDelta: number（プレイヤー視点）。
- **Stats**: gamesPlayed: number, wins: number, losses: number, winRate: number（算出可）。
- 永続化は行わず、メモリ上のオブジェクトのみ。リロードで破棄される。

### Data Contracts & Integration

- ドメイン⇔UI の境界では GameState および RoundResult / Stats をそのまま渡す。シリアライズは不要（同一フロント内）。

---

## Error Handling

### Error Strategy

- ドメイン層: 不正な状態遷移（例: 終了済みラウンドで playerAction）は型またはガードで防ぎ、発生時は明確なエラーを返す。HandEvaluator はカード数不足等でエラーを返すか例外とする。
- UI層: ネットワークなしのため、主にドメインのエラーをキャッチし、ユーザーに短いメッセージで伝える。リトライは不要（状態はメモリのみ）。

### Error Categories

- **User Errors**: 無効なアクション（例: スタック不足でベット）→ ボタンをあらかじめ無効化し、発生時は「選択できません」等のメッセージ。
- **Business Logic**: 不正な状態でのメソッド呼び出し → 開発時 assertion または TypeError。本番では呼び出し側で前提を満たす。

### Monitoring

- 本機能ではサーバ・永続化がないため、コンソールログ程度。エラーはコンソールに出力し、UIでは汎用メッセージを表示する方針で十分とする。

---

## Testing Strategy

- **Unit Tests (Vitest)**: Deck の初期化・シャッフル・取り出し。HandEvaluator の役判定・比較（複数パターン）。GameEngine の配布・ポット更新・フォールド時の状態遷移。CpuStrategy の decideAction とオプション変更時の挙動差。StatsTracker の集計。
- **Integration Tests**: GameEngine と CpuStrategy / HandEvaluator / StatsTracker を組み合わせた1ラウンドフロー。配布→ベッティング→ショーダウン→統計更新まで。
- **E2E / UI Tests (Playwright)**: 新規ゲーム開始→アクションボタン表示・クリック→スタック・ポットの変化→ラウンド終了時の勝者・役表示→統計パネル更新。リロード説明テキストの表示。CPU思考中の表示（必要なら遅延を短くして検証）。

---

## Supporting References

- カード配布と役判定の解釈・リスク: `.kiro/specs/7-card-stud-webapp/research.md`
- ステアリング: `.kiro/steering/product.md`, `tech.md`, `structure.md`

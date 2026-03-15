# Research & Design Decisions: 7-card-stud-webapp

---
**Purpose**: 設計に必要なディスカバリ結果とアーキテクチャ検討の記録。

---

## Summary

- **Feature**: 7-card-stud-webapp
- **Discovery Scope**: New Feature（グリーンフィールド）
- **Key Findings**:
  - 人間2枚・CPU5枚配りは、共通ボード5枚と組み合わせて双方が5カード役を構成する解釈で一貫した役判定が可能。
  - ドメイン／UI分離の既存ステアリングに合わせ、GameEngine・CpuStrategy・HandEvaluator をドメイン層に集約する構成が妥当。
  - Apple HIG に沿い、クリーンなレイアウト・十分な余白・読みやすいタイポグラフィ・控えめな装飾をUI方針とする。

## Research Log

### 7カードスタッド簡易ルール（人間2・CPU5の解釈）

- **Context**: 要件の「人間に2枚、ディーラーであるCPUに5枚配る」を、役判定と整合させるため。
- **Sources Consulted**: 標準7スタッドルール（Pagat, Wikipedia）、本プロジェクト要件。
- **Findings**:
  - 標準7スタッドは各プレイヤーに7枚（2ダウン+5アップ等）。本仕様は配布数を非対称（2 vs 5）にしている。
  - 役は5カードで比較するため、共通ボード5枚を導入し、人間は2枚＋ボード5枚からベスト5、CPUは手札5枚＋ボード5枚からベスト5を選ぶ形にすると、既存のHandEvaluatorパターンがそのまま使える。
  - 配布順: デッキ初期化→人間に2枚（ホール）→CPUに5枚（ホール）→ボード5枚。合計12枚使用。
- **Implications**: GameState に playerHand(2), cpuHand(5), boardCards(5) を保持。HandEvaluator は 7枚または5枚からベスト5を選ぶインターフェースで共通化可能。

### Apple風UI（HIG）

- **Context**: 要件5「Apple公式アプリでよくありそうな感じ」の具体化。
- **Sources Consulted**: Apple Human Interface Guidelines（Typography, Layout）、一般解説。
- **Findings**:
  - 1フォントファミリに統一、ウェイト・サイズ・色で階層表現。余白を十分に取り、主要コンテンツを前面に。
  - タップ領域は最低44pt相当確保。角丸・控えめなシャドウで一貫したコンポーネントスタイル。
- **Implications**: UI層でフォント・余白・角丸・シャドウを変数化し、スタイルガイドを1箇所で管理する方針を設計に記載。

### アーキテクチャパターン

- **Context**: ステアリングの「ドメイン／UI分離」を満たす構成の確認。
- **Findings**:
  - 既存ステアリング（structure.md）で GameEngine / CpuStrategy / HandEvaluator / StatsTracker がドメイン、GameView / GameController / CardRenderer がUIと定義済み。
  - フロントのみ・永続化なしのため、レイヤーはドメイン層とUI層の2層で十分。バックエンド・メッセージングは不要。
- **Implications**: design.md でこの境界をそのまま採用し、コンポーネント表で依存方向を明示する。

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| ドメイン+UI 2層 | ゲームロジックをドメインに、描画・入力をUIに分離 | ステアリングと一致、テスト容易 | なし | 採用 |
| MVC | Model-View-Controller | 一般的 | 本プロジェクトの「GameEngine窓口」パターンとやや重複 | 採用せず |

## Design Decisions

### Decision: カード配布と役判定の解釈

- **Context**: 人間2枚・CPU5枚のみだと5カード役が作れないため、役比較ルールを決める必要がある。
- **Alternatives Considered**:
  1. 人間は2カードのみの「2カード役」、CPUは5カード役で、別々のランキングで比較する。
  2. 共通ボード5枚を導入し、人間は2+5からベスト5、CPUは5+5からベスト5を選んで同一の5カード役で比較する。
- **Selected Approach**: 2。共通ボード5枚を配り、双方が5カード役で比較する。
- **Rationale**: 既存のHandEvaluator（5カード役）をそのまま再利用でき、役の強さ比較が一義的になる。
- **Trade-offs**: 配布カード数が12枚となり、デッキから取り切る枚数が増える。本ゲームでは1ラウンドで十分。
- **Follow-up**: 実装時に配布順（人間2→CPU5→ボード5）とデッキからの取り順をテストで固定する。

### Decision: CPU思考の「一定時間」表示

- **Context**: 要件3.2で「一定時間表示し、その後にアクション結果を表示」とある。
- **Selected Approach**: UI層で短い遅延（例: 500–1500ms）を設け、その間「CPU思考中…」を表示してからCpuStrategyの結果を表示する。
- **Rationale**: 非同期で遅延するだけのため、ドメイン層は同期的に `decideAction(state)` を返すインターフェースでよい。遅延はUIの責務。
- **Follow-up**: 遅延時間は定数または設定で変更可能にし、テストでは0またはモックで即時返却できるようにする。

## Risks & Mitigations

- **役判定のエッジケース**: 2枚＋5枚・5枚＋5枚の組み合わせで同一ランクになった場合の勝者判定（キッカー等）をHandEvaluatorで明確に定義する。単体テストでカバー。
- **UI遅延とテスト**: CPU思考の遅延はE2Eではタイムアウトを長めに取るか、テスト用に無効化できるようにする。
- **Apple風の主観性**: 「Apple風」は具体的な数値より方針（クリーン・余白・タイポグラフィ）で設計に記載し、実装時にサンプル画面で確認する。

## References

- [Seven-Card Stud (Pagat)](https://www.pagat.com/poker/variants/7stud.html) — 標準ルールの参照
- Apple Human Interface Guidelines（Typography, Layout）— UI方針の参照

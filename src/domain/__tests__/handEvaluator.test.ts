import { describe, it, expect } from 'vitest';
import { createCard } from '../card';
import type { Card } from '../card';
import { evaluate, compare, findBestHand } from '../handEvaluator';
import type { HandRank } from '../handEvaluator';

// カード生成ヘルパー（テスト可読性向上）
function cards(...specs: [string, string][]): Card[] {
  return specs.map(([suit, rank]) =>
    createCard(
      suit as 'hearts' | 'diamonds' | 'clubs' | 'spades',
      rank as Card['rank'],
    ),
  );
}

describe('handEvaluator', () => {
  describe('evaluate', () => {
    describe('役判定', () => {
      it('should detect highCard when no pattern matches', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('highCard');
        expect(result.cards).toHaveLength(5);
      });

      it('should detect onePair', () => {
        // Given
        const hand = cards(
          ['hearts', '10'],
          ['diamonds', '10'],
          ['clubs', '5'],
          ['spades', '8'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('onePair');
      });

      it('should detect twoPair', () => {
        // Given
        const hand = cards(
          ['hearts', '10'],
          ['diamonds', '10'],
          ['clubs', '5'],
          ['spades', '5'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('twoPair');
      });

      it('should detect threeOfAKind', () => {
        // Given
        const hand = cards(
          ['hearts', '7'],
          ['diamonds', '7'],
          ['clubs', '7'],
          ['spades', '2'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('threeOfAKind');
      });

      it('should detect straight', () => {
        // Given
        const hand = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '7'],
          ['spades', '8'],
          ['hearts', '9'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straight');
      });

      it('should detect flush', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['hearts', '5'],
          ['hearts', '9'],
          ['hearts', 'J'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('flush');
      });

      it('should detect fullHouse', () => {
        // Given
        const hand = cards(
          ['hearts', 'Q'],
          ['diamonds', 'Q'],
          ['clubs', 'Q'],
          ['spades', '4'],
          ['hearts', '4'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('fullHouse');
      });

      it('should detect fourOfAKind', () => {
        // Given
        const hand = cards(
          ['hearts', '3'],
          ['diamonds', '3'],
          ['clubs', '3'],
          ['spades', '3'],
          ['hearts', 'A'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('fourOfAKind');
      });

      it('should detect straightFlush', () => {
        // Given
        const hand = cards(
          ['spades', '5'],
          ['spades', '6'],
          ['spades', '7'],
          ['spades', '8'],
          ['spades', '9'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straightFlush');
      });
    });

    describe('エッジケース: ストレート', () => {
      it('should detect A-2-3-4-5 wheel straight', () => {
        // Given
        const hand = cards(
          ['hearts', 'A'],
          ['diamonds', '2'],
          ['clubs', '3'],
          ['spades', '4'],
          ['hearts', '5'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straight');
      });

      it('should detect 10-J-Q-K-A broadway straight', () => {
        // Given
        const hand = cards(
          ['hearts', '10'],
          ['diamonds', 'J'],
          ['clubs', 'Q'],
          ['spades', 'K'],
          ['hearts', 'A'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straight');
      });

      it('should rank A-2-3-4-5 as weaker than 2-3-4-5-6', () => {
        // Given
        const wheel = cards(
          ['hearts', 'A'],
          ['diamonds', '2'],
          ['clubs', '3'],
          ['spades', '4'],
          ['hearts', '5'],
        );
        const sixHigh = cards(
          ['hearts', '2'],
          ['diamonds', '3'],
          ['clubs', '4'],
          ['spades', '5'],
          ['hearts', '6'],
        );

        // When
        const comparison = compare(wheel, sixHigh);

        // Then
        expect(comparison).toBeLessThan(0);
      });

      it('should rank 10-J-Q-K-A as the strongest straight', () => {
        // Given
        const broadway = cards(
          ['hearts', '10'],
          ['diamonds', 'J'],
          ['clubs', 'Q'],
          ['spades', 'K'],
          ['hearts', 'A'],
        );
        const nineHigh = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '7'],
          ['spades', '8'],
          ['hearts', '9'],
        );

        // When
        const comparison = compare(broadway, nineHigh);

        // Then
        expect(comparison).toBeGreaterThan(0);
      });
    });

    describe('エッジケース: ストレートフラッシュ', () => {
      it('should detect A-2-3-4-5 suited as straightFlush', () => {
        // Given
        const hand = cards(
          ['spades', 'A'],
          ['spades', '2'],
          ['spades', '3'],
          ['spades', '4'],
          ['spades', '5'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straightFlush');
      });

      it('should detect 10-J-Q-K-A suited as straightFlush (royal flush)', () => {
        // Given
        const hand = cards(
          ['hearts', '10'],
          ['hearts', 'J'],
          ['hearts', 'Q'],
          ['hearts', 'K'],
          ['hearts', 'A'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.rank).toBe('straightFlush');
      });
    });

    describe('HandRankResult の構造', () => {
      it('should return rankValue as numeric ordering', () => {
        // Given
        const highCard = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
          ['hearts', 'K'],
        );
        const onePair = cards(
          ['hearts', '10'],
          ['diamonds', '10'],
          ['clubs', '5'],
          ['spades', '8'],
          ['hearts', 'K'],
        );

        // When
        const highCardResult = evaluate(highCard);
        const onePairResult = evaluate(onePair);

        // Then
        expect(highCardResult.rankValue).toBeLessThan(onePairResult.rankValue);
      });

      it('should return exactly 5 cards in the result', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.cards).toHaveLength(5);
      });

      it('should return a description string', () => {
        // Given
        const hand = cards(
          ['hearts', 'Q'],
          ['diamonds', 'Q'],
          ['clubs', 'Q'],
          ['spades', '4'],
          ['hearts', '4'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.description).toBeTruthy();
        expect(typeof result.description).toBe('string');
      });

      it('should return tiebreakers as a non-empty array', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
          ['hearts', 'K'],
        );

        // When
        const result = evaluate(hand);

        // Then
        expect(result.tiebreakers.length).toBeGreaterThan(0);
      });
    });

    describe('エラー', () => {
      it('should throw when given fewer than 5 cards', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
        );

        // When / Then
        expect(() => evaluate(hand)).toThrow();
      });

      it('should throw when given more than 5 cards', () => {
        // Given
        const hand = cards(
          ['hearts', '2'],
          ['diamonds', '5'],
          ['clubs', '9'],
          ['spades', 'J'],
          ['hearts', 'K'],
          ['diamonds', 'A'],
        );

        // When / Then
        expect(() => evaluate(hand)).toThrow();
      });
    });
  });

  describe('compare', () => {
    describe('異なる役の比較', () => {
      it('should rank straightFlush over fourOfAKind', () => {
        // Given
        const straightFlush = cards(
          ['spades', '5'],
          ['spades', '6'],
          ['spades', '7'],
          ['spades', '8'],
          ['spades', '9'],
        );
        const fourOfAKind = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'A'],
          ['spades', 'A'],
          ['hearts', 'K'],
        );

        // When
        const result = compare(straightFlush, fourOfAKind);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank fourOfAKind over fullHouse', () => {
        // Given
        const fourOfAKind = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['hearts', '2'],
        );
        const fullHouse = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'A'],
          ['spades', 'K'],
          ['hearts', 'K'],
        );

        // When
        const result = compare(fourOfAKind, fullHouse);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank fullHouse over flush', () => {
        // Given
        const fullHouse = cards(
          ['hearts', '3'],
          ['diamonds', '3'],
          ['clubs', '3'],
          ['spades', '2'],
          ['hearts', '2'],
        );
        const flush = cards(
          ['hearts', 'A'],
          ['hearts', 'K'],
          ['hearts', 'Q'],
          ['hearts', 'J'],
          ['hearts', '9'],
        );

        // When
        const result = compare(fullHouse, flush);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank flush over straight', () => {
        // Given
        const flush = cards(
          ['clubs', '2'],
          ['clubs', '5'],
          ['clubs', '7'],
          ['clubs', '9'],
          ['clubs', 'J'],
        );
        const straight = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '8'],
          ['spades', '7'],
          ['hearts', '9'],
        );

        // When
        const result = compare(flush, straight);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank straight over threeOfAKind', () => {
        // Given
        const straight = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '7'],
          ['spades', '8'],
          ['hearts', '9'],
        );
        const threeOfAKind = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'A'],
          ['spades', '3'],
          ['hearts', '2'],
        );

        // When
        const result = compare(straight, threeOfAKind);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank threeOfAKind over twoPair', () => {
        // Given
        const threeOfAKind = cards(
          ['hearts', '2'],
          ['diamonds', '2'],
          ['clubs', '2'],
          ['spades', '3'],
          ['hearts', '4'],
        );
        const twoPair = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'K'],
          ['spades', 'K'],
          ['hearts', 'Q'],
        );

        // When
        const result = compare(threeOfAKind, twoPair);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank twoPair over onePair', () => {
        // Given
        const twoPair = cards(
          ['hearts', '2'],
          ['diamonds', '2'],
          ['clubs', '3'],
          ['spades', '3'],
          ['hearts', '4'],
        );
        const onePair = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'K'],
          ['spades', 'Q'],
          ['hearts', 'J'],
        );

        // When
        const result = compare(twoPair, onePair);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank onePair over highCard', () => {
        // Given
        const onePair = cards(
          ['hearts', '2'],
          ['diamonds', '2'],
          ['clubs', '5'],
          ['spades', '8'],
          ['hearts', '10'],
        );
        const highCard = cards(
          ['hearts', 'A'],
          ['diamonds', 'K'],
          ['clubs', 'Q'],
          ['spades', 'J'],
          ['hearts', '9'],
        );

        // When
        const result = compare(onePair, highCard);

        // Then
        expect(result).toBeGreaterThan(0);
      });
    });

    describe('同役でのキッカー比較', () => {
      it('should compare highCard hands by highest card descending', () => {
        // Given
        const handA = cards(
          ['hearts', 'A'],
          ['diamonds', '10'],
          ['clubs', '8'],
          ['spades', '5'],
          ['hearts', '3'],
        );
        const handB = cards(
          ['hearts', 'K'],
          ['diamonds', '10'],
          ['clubs', '8'],
          ['spades', '5'],
          ['hearts', '3'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare onePair hands by pair rank then kickers', () => {
        // Given: 両方ワンペアだが、ペアのランクが異なる
        const pairOfKings = cards(
          ['hearts', 'K'],
          ['diamonds', 'K'],
          ['clubs', '5'],
          ['spades', '3'],
          ['hearts', '2'],
        );
        const pairOfQueens = cards(
          ['hearts', 'Q'],
          ['diamonds', 'Q'],
          ['clubs', 'A'],
          ['spades', 'J'],
          ['hearts', '10'],
        );

        // When
        const result = compare(pairOfKings, pairOfQueens);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare onePair hands by kicker when pair rank is same', () => {
        // Given: 同じペアだがキッカーが異なる
        const handA = cards(
          ['hearts', '10'],
          ['diamonds', '10'],
          ['clubs', 'A'],
          ['spades', '8'],
          ['hearts', '5'],
        );
        const handB = cards(
          ['clubs', '10'],
          ['spades', '10'],
          ['hearts', 'K'],
          ['diamonds', '8'],
          ['clubs', '5'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare twoPair by higher pair then lower pair then kicker', () => {
        // Given
        const handA = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', '3'],
          ['spades', '3'],
          ['hearts', '2'],
        );
        const handB = cards(
          ['hearts', 'K'],
          ['diamonds', 'K'],
          ['clubs', 'Q'],
          ['spades', 'Q'],
          ['hearts', 'J'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare fullHouse by three-of-a-kind rank then pair rank', () => {
        // Given
        const handA = cards(
          ['hearts', 'K'],
          ['diamonds', 'K'],
          ['clubs', 'K'],
          ['spades', '2'],
          ['hearts', '2'],
        );
        const handB = cards(
          ['hearts', 'Q'],
          ['diamonds', 'Q'],
          ['clubs', 'Q'],
          ['spades', 'A'],
          ['hearts', 'A'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare fourOfAKind hands by quad rank then kicker', () => {
        // Given: 9のフォーカード vs 5のフォーカード
        const handA = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['hearts', '2'],
        );
        const handB = cards(
          ['hearts', '5'],
          ['diamonds', '5'],
          ['clubs', '5'],
          ['spades', '5'],
          ['hearts', 'A'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare fourOfAKind hands by kicker when quad rank is same', () => {
        // Given: 同じ9のフォーカードだがキッカーが異なる
        const handA = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['hearts', 'A'],
        );
        const handB = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['hearts', 'K'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare threeOfAKind hands by trips rank then kickers', () => {
        // Given: Kのスリーカード vs Qのスリーカード
        const handA = cards(
          ['hearts', 'K'],
          ['diamonds', 'K'],
          ['clubs', 'K'],
          ['spades', '3'],
          ['hearts', '2'],
        );
        const handB = cards(
          ['hearts', 'Q'],
          ['diamonds', 'Q'],
          ['clubs', 'Q'],
          ['spades', 'A'],
          ['hearts', 'J'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare threeOfAKind hands by kicker when trips rank is same', () => {
        // Given: 同じ7のスリーカードだがキッカーが異なる
        const handA = cards(
          ['hearts', '7'],
          ['diamonds', '7'],
          ['clubs', '7'],
          ['spades', 'A'],
          ['hearts', '5'],
        );
        const handB = cards(
          ['hearts', '7'],
          ['diamonds', '7'],
          ['clubs', '7'],
          ['spades', 'K'],
          ['hearts', '5'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should compare straightFlush hands by high card', () => {
        // Given: 9-highストレートフラッシュ vs 7-highストレートフラッシュ
        const handA = cards(
          ['spades', '5'],
          ['spades', '6'],
          ['spades', '7'],
          ['spades', '8'],
          ['spades', '9'],
        );
        const handB = cards(
          ['hearts', '3'],
          ['hearts', '4'],
          ['hearts', '5'],
          ['hearts', '6'],
          ['hearts', '7'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });

      it('should rank wheel straightFlush lower than normal straightFlush', () => {
        // Given: A-2-3-4-5ストレートフラッシュ（wheel） vs 2-3-4-5-6ストレートフラッシュ
        const wheel = cards(
          ['spades', 'A'],
          ['spades', '2'],
          ['spades', '3'],
          ['spades', '4'],
          ['spades', '5'],
        );
        const sixHigh = cards(
          ['hearts', '2'],
          ['hearts', '3'],
          ['hearts', '4'],
          ['hearts', '5'],
          ['hearts', '6'],
        );

        // When
        const result = compare(wheel, sixHigh);

        // Then
        expect(result).toBeLessThan(0);
      });

      it('should compare flush hands by highest card descending', () => {
        // Given
        const handA = cards(
          ['hearts', 'A'],
          ['hearts', '10'],
          ['hearts', '8'],
          ['hearts', '5'],
          ['hearts', '3'],
        );
        const handB = cards(
          ['diamonds', 'A'],
          ['diamonds', '10'],
          ['diamonds', '8'],
          ['diamonds', '5'],
          ['diamonds', '2'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBeGreaterThan(0);
      });
    });

    describe('引き分け', () => {
      it('should return 0 when both hands have identical strength', () => {
        // Given: 同じランク構成の異なるスートの手
        const handA = cards(
          ['hearts', 'A'],
          ['hearts', 'K'],
          ['hearts', 'Q'],
          ['hearts', 'J'],
          ['hearts', '9'],
        );
        const handB = cards(
          ['diamonds', 'A'],
          ['diamonds', 'K'],
          ['diamonds', 'Q'],
          ['diamonds', 'J'],
          ['diamonds', '9'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBe(0);
      });

      it('should return 0 for identical twoPair hands', () => {
        // Given
        const handA = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', '5'],
          ['spades', '5'],
          ['hearts', '9'],
        );
        const handB = cards(
          ['clubs', 'A'],
          ['spades', 'A'],
          ['hearts', '5'],
          ['diamonds', '5'],
          ['clubs', '9'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBe(0);
      });

      it('should return 0 for identical straight hands', () => {
        // Given
        const handA = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '7'],
          ['spades', '8'],
          ['hearts', '9'],
        );
        const handB = cards(
          ['clubs', '5'],
          ['spades', '6'],
          ['hearts', '7'],
          ['diamonds', '8'],
          ['clubs', '9'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBe(0);
      });

      it('should return 0 for identical fourOfAKind hands', () => {
        // Given
        const handA = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['hearts', 'K'],
        );
        const handB = cards(
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '9'],
          ['spades', '9'],
          ['diamonds', 'K'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBe(0);
      });

      it('should return 0 for identical onePair hands', () => {
        // Given
        const handA = cards(
          ['hearts', '10'],
          ['diamonds', '10'],
          ['clubs', 'A'],
          ['spades', '8'],
          ['hearts', '5'],
        );
        const handB = cards(
          ['clubs', '10'],
          ['spades', '10'],
          ['hearts', 'A'],
          ['diamonds', '8'],
          ['clubs', '5'],
        );

        // When
        const result = compare(handA, handB);

        // Then
        expect(result).toBe(0);
      });
    });
  });

  describe('findBestHand', () => {
    describe('7枚からベスト5選択（人間側シナリオ）', () => {
      it('should find the best 5-card hand from 7 cards', () => {
        // Given: 7枚の中にフラッシュが隠れている
        const sevenCards = cards(
          ['hearts', 'A'],
          ['hearts', 'K'],
          ['hearts', '10'],
          ['hearts', '7'],
          ['hearts', '3'],
          ['diamonds', '2'],
          ['clubs', '9'],
        );

        // When
        const result = findBestHand(sevenCards);

        // Then
        expect(result.rank).toBe('flush');
        expect(result.cards).toHaveLength(5);
        expect(result.cards.every((c) => c.suit === 'hearts')).toBe(true);
      });

      it('should select the strongest combination from 7 cards', () => {
        // Given: 7枚の中にストレートとワンペアがある場合、ストレートを選ぶ
        const sevenCards = cards(
          ['hearts', '5'],
          ['diamonds', '6'],
          ['clubs', '7'],
          ['spades', '8'],
          ['hearts', '9'],
          ['diamonds', '9'],
          ['clubs', '2'],
        );

        // When
        const result = findBestHand(sevenCards);

        // Then
        expect(result.rank).toBe('straight');
      });
    });

    describe('10枚からベスト5選択（CPU側シナリオ）', () => {
      it('should find the best 5-card hand from 10 cards', () => {
        // Given: 10枚の中にフルハウスが構成可能
        const tenCards = cards(
          ['hearts', 'J'],
          ['diamonds', 'J'],
          ['clubs', 'J'],
          ['spades', '8'],
          ['hearts', '8'],
          ['diamonds', '3'],
          ['clubs', '5'],
          ['spades', '2'],
          ['hearts', '4'],
          ['diamonds', '9'],
        );

        // When
        const result = findBestHand(tenCards);

        // Then
        expect(result.rank).toBe('fullHouse');
        expect(result.cards).toHaveLength(5);
      });

      it('should find straightFlush from 10 cards when possible', () => {
        // Given: 10枚の中にストレートフラッシュが隠れている
        const tenCards = cards(
          ['clubs', '4'],
          ['clubs', '5'],
          ['clubs', '6'],
          ['clubs', '7'],
          ['clubs', '8'],
          ['hearts', 'A'],
          ['diamonds', 'K'],
          ['spades', '2'],
          ['hearts', '3'],
          ['diamonds', '10'],
        );

        // When
        const result = findBestHand(tenCards);

        // Then
        expect(result.rank).toBe('straightFlush');
      });
    });

    describe('5枚ちょうどの場合', () => {
      it('should evaluate 5 cards directly', () => {
        // Given
        const fiveCards = cards(
          ['hearts', 'A'],
          ['diamonds', 'A'],
          ['clubs', 'K'],
          ['spades', 'K'],
          ['hearts', 'Q'],
        );

        // When
        const result = findBestHand(fiveCards);

        // Then
        expect(result.rank).toBe('twoPair');
        expect(result.cards).toHaveLength(5);
      });
    });
  });

  describe('findBestHand タイブレーカー境界', () => {
    it('should distinguish fullHouse by pair rank when three-of-a-kind rank is same', () => {
      // Given: 同じスリーカード（K）だがペアが異なるフルハウス同士
      const handA = cards(
        ['hearts', 'K'],
        ['diamonds', 'K'],
        ['clubs', 'K'],
        ['spades', 'Q'],
        ['hearts', 'Q'],
        ['diamonds', '3'],
        ['clubs', '2'],
      );
      const handB = cards(
        ['hearts', 'K'],
        ['diamonds', 'K'],
        ['clubs', 'K'],
        ['spades', '4'],
        ['hearts', '4'],
        ['diamonds', '9'],
        ['clubs', '7'],
      );

      // When
      const bestA = findBestHand(handA);
      const bestB = findBestHand(handB);
      const result = compare(bestA.cards, bestB.cards);

      // Then
      expect(bestA.rank).toBe('fullHouse');
      expect(bestB.rank).toBe('fullHouse');
      expect(result).toBeGreaterThan(0);
    });

    it('should distinguish twoPair by kicker when both pairs are same rank', () => {
      // Given: 同じツーペア（A-5）だがキッカーが異なる
      const handA = cards(
        ['hearts', 'A'],
        ['diamonds', 'A'],
        ['clubs', '5'],
        ['spades', '5'],
        ['hearts', 'K'],
        ['diamonds', '3'],
        ['clubs', '2'],
      );
      const handB = cards(
        ['clubs', 'A'],
        ['spades', 'A'],
        ['hearts', '5'],
        ['diamonds', '5'],
        ['clubs', '9'],
        ['spades', '3'],
        ['hearts', '2'],
      );

      // When
      const bestA = findBestHand(handA);
      const bestB = findBestHand(handB);
      const result = compare(bestA.cards, bestB.cards);

      // Then
      expect(bestA.rank).toBe('twoPair');
      expect(bestB.rank).toBe('twoPair');
      expect(result).toBeGreaterThan(0);
    });

    it('should return consistent results from findBestHand across multiple calls', () => {
      // Given: 同じ10枚のカード
      const tenCards = cards(
        ['hearts', '9'],
        ['diamonds', '9'],
        ['clubs', '7'],
        ['spades', '7'],
        ['hearts', 'A'],
        ['diamonds', '3'],
        ['clubs', '5'],
        ['spades', '2'],
        ['hearts', '4'],
        ['diamonds', '10'],
      );

      // When
      const result1 = findBestHand(tenCards);
      const result2 = findBestHand(tenCards);

      // Then
      expect(result1.rank).toBe(result2.rank);
      expect(result1.rankValue).toBe(result2.rankValue);
      expect(result1.tiebreakers).toEqual(result2.tiebreakers);
    });
  });

  describe('findBestHand エラー', () => {
    it('should throw when given fewer than 5 cards', () => {
      // Given
      const fourCards = cards(
        ['hearts', '2'],
        ['diamonds', '5'],
        ['clubs', '9'],
        ['spades', 'J'],
      );

      // When / Then
      expect(() => findBestHand(fourCards)).toThrow();
    });

    it('should throw when given 3 cards', () => {
      // Given
      const threeCards = cards(
        ['hearts', '2'],
        ['diamonds', '5'],
        ['clubs', '9'],
      );

      // When / Then
      expect(() => findBestHand(threeCards)).toThrow();
    });

    it('should throw when given 1 card', () => {
      // Given
      const oneCard = cards(['hearts', 'A']);

      // When / Then
      expect(() => findBestHand(oneCard)).toThrow();
    });

    it('should throw when given 0 cards', () => {
      // When / Then
      expect(() => findBestHand([])).toThrow();
    });
  });

  describe('rankValue の序列', () => {
    it('should assign rankValues in correct ascending order for all hand types', () => {
      // Given: 各役の代表的な手
      const hands: { rank: HandRank; hand: Card[] }[] = [
        {
          rank: 'highCard',
          hand: cards(
            ['hearts', '2'],
            ['diamonds', '5'],
            ['clubs', '9'],
            ['spades', 'J'],
            ['hearts', 'K'],
          ),
        },
        {
          rank: 'onePair',
          hand: cards(
            ['hearts', '10'],
            ['diamonds', '10'],
            ['clubs', '5'],
            ['spades', '8'],
            ['hearts', 'K'],
          ),
        },
        {
          rank: 'twoPair',
          hand: cards(
            ['hearts', '10'],
            ['diamonds', '10'],
            ['clubs', '5'],
            ['spades', '5'],
            ['hearts', 'K'],
          ),
        },
        {
          rank: 'threeOfAKind',
          hand: cards(
            ['hearts', '7'],
            ['diamonds', '7'],
            ['clubs', '7'],
            ['spades', '2'],
            ['hearts', 'K'],
          ),
        },
        {
          rank: 'straight',
          hand: cards(
            ['hearts', '5'],
            ['diamonds', '6'],
            ['clubs', '7'],
            ['spades', '8'],
            ['hearts', '9'],
          ),
        },
        {
          rank: 'flush',
          hand: cards(
            ['hearts', '2'],
            ['hearts', '5'],
            ['hearts', '9'],
            ['hearts', 'J'],
            ['hearts', 'K'],
          ),
        },
        {
          rank: 'fullHouse',
          hand: cards(
            ['hearts', 'Q'],
            ['diamonds', 'Q'],
            ['clubs', 'Q'],
            ['spades', '4'],
            ['hearts', '4'],
          ),
        },
        {
          rank: 'fourOfAKind',
          hand: cards(
            ['hearts', '3'],
            ['diamonds', '3'],
            ['clubs', '3'],
            ['spades', '3'],
            ['hearts', 'A'],
          ),
        },
        {
          rank: 'straightFlush',
          hand: cards(
            ['spades', '5'],
            ['spades', '6'],
            ['spades', '7'],
            ['spades', '8'],
            ['spades', '9'],
          ),
        },
      ];

      // When
      const results = hands.map(({ rank, hand }) => ({
        rank,
        result: evaluate(hand),
      }));

      // Then: rankValue は昇順であること
      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].result.rankValue).toBeLessThan(
          results[i + 1].result.rankValue,
        );
      }
    });
  });
});

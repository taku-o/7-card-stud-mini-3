import type { Card, Rank } from './card';
import {
  RANK_ORDER,
  HAND_RANK_VALUE,
  HAND_RANK_DESCRIPTION,
} from './handRank';
import type { HandRank, HandRankResult } from './handRank';

export type { HandRank, HandRankResult };

function rankValue(rank: Rank): number {
  return RANK_ORDER[rank];
}

function sortByRankDesc(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => rankValue(b.rank) - rankValue(a.rank));
}

function countRanks(cards: Card[]): Map<Rank, number> {
  const counts = new Map<Rank, number>();
  for (const card of cards) {
    counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  }
  return counts;
}

function isFlush(cards: Card[]): boolean {
  return cards.every((c) => c.suit === cards[0].suit);
}

function getStraightHighValue(cards: Card[]): number | null {
  const values = sortByRankDesc(cards).map((c) => rankValue(c.rank));

  if (values[0] - values[4] === 4 && new Set(values).size === 5) {
    return values[0];
  }

  // Ace acts as 1 in A-2-3-4-5 wheel
  if (
    values[0] === 14 &&
    values[1] === 5 &&
    values[2] === 4 &&
    values[3] === 3 &&
    values[4] === 2
  ) {
    return 5;
  }

  return null;
}

type RankGroup = {
  four: { rank: Rank } | null;
  three: { rank: Rank } | null;
  pairs: { rank: Rank }[];
};

function groupByCount(counts: Map<Rank, number>): RankGroup {
  let four: { rank: Rank } | null = null;
  let three: { rank: Rank } | null = null;
  const pairs: { rank: Rank }[] = [];

  for (const [rank, count] of counts) {
    if (count === 4) {
      four = { rank };
    } else if (count === 3) {
      three = { rank };
    } else if (count === 2) {
      pairs.push({ rank });
    }
  }

  pairs.sort((a, b) => rankValue(b.rank) - rankValue(a.rank));

  return { four, three, pairs };
}

function buildResult(
  rank: HandRank,
  cards: Card[],
  tiebreakers: number[],
): HandRankResult {
  return {
    rank,
    rankValue: HAND_RANK_VALUE[rank],
    cards,
    tiebreakers,
    description: HAND_RANK_DESCRIPTION[rank],
  };
}

function evaluateFiveCards(cards: Card[]): HandRankResult {
  const counts = countRanks(cards);
  const sorted = sortByRankDesc(cards);
  const flushFlag = isFlush(cards);
  const straightHigh = getStraightHighValue(cards);
  const straightFlag = straightHigh !== null;

  if (straightFlag && flushFlag) {
    return buildResult('straightFlush', sorted, [straightHigh]);
  }

  const groups = groupByCount(counts);

  if (groups.four) {
    const kicker = sorted.find((c) => c.rank !== groups.four!.rank)!;
    return buildResult(
      'fourOfAKind',
      sorted,
      [rankValue(groups.four.rank), rankValue(kicker.rank)],
    );
  }

  if (groups.three && groups.pairs.length >= 1) {
    return buildResult(
      'fullHouse',
      sorted,
      [rankValue(groups.three.rank), rankValue(groups.pairs[0].rank)],
    );
  }

  if (flushFlag) {
    return buildResult(
      'flush',
      sorted,
      sorted.map((c) => rankValue(c.rank)),
    );
  }

  if (straightFlag) {
    return buildResult('straight', sorted, [straightHigh]);
  }

  if (groups.three) {
    const kickers = sorted
      .filter((c) => c.rank !== groups.three!.rank)
      .map((c) => rankValue(c.rank));
    return buildResult(
      'threeOfAKind',
      sorted,
      [rankValue(groups.three.rank), ...kickers],
    );
  }

  if (groups.pairs.length === 2) {
    const [highPair, lowPair] = groups.pairs;
    const kicker = sorted.find(
      (c) => c.rank !== highPair.rank && c.rank !== lowPair.rank,
    )!;
    return buildResult('twoPair', sorted, [
      rankValue(highPair.rank),
      rankValue(lowPair.rank),
      rankValue(kicker.rank),
    ]);
  }

  if (groups.pairs.length === 1) {
    const kickers = sorted
      .filter((c) => c.rank !== groups.pairs[0].rank)
      .map((c) => rankValue(c.rank));
    return buildResult(
      'onePair',
      sorted,
      [rankValue(groups.pairs[0].rank), ...kickers],
    );
  }

  return buildResult(
    'highCard',
    sorted,
    sorted.map((c) => rankValue(c.rank)),
  );
}

function compareTwoResults(a: HandRankResult, b: HandRankResult): number {
  if (a.rankValue !== b.rankValue) {
    return a.rankValue - b.rankValue;
  }

  const len = Math.min(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    if (a.tiebreakers[i] !== b.tiebreakers[i]) {
      return a.tiebreakers[i] - b.tiebreakers[i];
    }
  }

  return 0;
}

function* combinations(arr: Card[], k: number): Generator<Card[]> {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = 0; i <= arr.length - k; i++) {
    for (const rest of combinations(arr.slice(i + 1), k - 1)) {
      yield [arr[i], ...rest];
    }
  }
}

/**
 * 5枚のカードの役を判定する。5枚でなければエラー。
 */
export function evaluate(cards: Card[]): HandRankResult {
  if (cards.length !== 5) {
    throw new Error(
      `Exactly 5 cards are required, got ${cards.length}`,
    );
  }
  return evaluateFiveCards(cards);
}

/**
 * 2つの5枚ハンドを比較する。
 * 戻り値: 正=aが強い、負=bが強い、0=引き分け
 */
export function compare(a: Card[], b: Card[]): number {
  const resultA = evaluate(a);
  const resultB = evaluate(b);
  return compareTwoResults(resultA, resultB);
}

/**
 * N枚（5枚以上）からベスト5枚の組み合わせを選ぶ。
 */
export function findBestHand(cards: Card[]): HandRankResult {
  if (cards.length < 5) {
    throw new Error(
      `At least 5 cards are required, got ${cards.length}`,
    );
  }

  if (cards.length === 5) {
    return evaluate(cards);
  }

  let best: HandRankResult | null = null;

  for (const combo of combinations(cards, 5)) {
    const result = evaluateFiveCards(combo);
    if (best === null || compareTwoResults(result, best) > 0) {
      best = result;
    }
  }

  return best!;
}

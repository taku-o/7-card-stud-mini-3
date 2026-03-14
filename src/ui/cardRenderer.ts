import type { Card, Suit } from '../domain/card';

const SUIT_SYMBOLS: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const RED_SUITS: ReadonlySet<Suit> = new Set(['hearts', 'diamonds']);

export function renderCard(card: Card): HTMLElement {
  const el = document.createElement('div');
  el.classList.add('card');

  const colorClass = RED_SUITS.has(card.suit) ? 'card-red' : 'card-black';
  el.classList.add(colorClass);

  const symbol = SUIT_SYMBOLS[card.suit];
  el.textContent = `${card.rank}${symbol}`;

  return el;
}

function renderFaceDownCard(): HTMLElement {
  const el = document.createElement('div');
  el.classList.add('card', 'card-facedown');
  return el;
}

export function renderHand(
  cards: readonly Card[],
  faceDown = false,
): HTMLElement {
  const container = document.createElement('div');
  container.classList.add('hand');

  for (const card of cards) {
    const cardEl = faceDown ? renderFaceDownCard() : renderCard(card);
    container.appendChild(cardEl);
  }

  return container;
}

export function renderBoard(cards: readonly Card[]): HTMLElement {
  const container = document.createElement('div');
  container.classList.add('board');

  for (const card of cards) {
    container.appendChild(renderCard(card));
  }

  return container;
}

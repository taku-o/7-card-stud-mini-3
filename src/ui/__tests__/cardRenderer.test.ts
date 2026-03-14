// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { renderCard, renderHand, renderBoard } from '../cardRenderer';
import { createCard } from '../../domain/card';
import type { Card } from '../../domain/card';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('renderCard', () => {
  it('should return an HTMLElement', () => {
    // Given
    const card = createCard('hearts', 'A');

    // When
    const element = renderCard(card);

    // Then
    expect(element).toBeInstanceOf(HTMLElement);
  });

  it('should display the rank', () => {
    // Given
    const card = createCard('spades', 'K');

    // When
    const element = renderCard(card);

    // Then
    expect(element.textContent).toContain('K');
  });

  it('should display the suit symbol for hearts', () => {
    // Given
    const card = createCard('hearts', '10');

    // When
    const element = renderCard(card);

    // Then
    expect(element.textContent).toContain('♥');
  });

  it('should display the suit symbol for diamonds', () => {
    // Given
    const card = createCard('diamonds', 'Q');

    // When
    const element = renderCard(card);

    // Then
    expect(element.textContent).toContain('♦');
  });

  it('should display the suit symbol for clubs', () => {
    // Given
    const card = createCard('clubs', 'J');

    // When
    const element = renderCard(card);

    // Then
    expect(element.textContent).toContain('♣');
  });

  it('should display the suit symbol for spades', () => {
    // Given
    const card = createCard('spades', '5');

    // When
    const element = renderCard(card);

    // Then
    expect(element.textContent).toContain('♠');
  });

  it('should apply red color class for hearts', () => {
    // Given
    const card = createCard('hearts', 'A');

    // When
    const element = renderCard(card);

    // Then
    expect(element.classList.contains('card-red')).toBe(true);
  });

  it('should apply red color class for diamonds', () => {
    // Given
    const card = createCard('diamonds', '7');

    // When
    const element = renderCard(card);

    // Then
    expect(element.classList.contains('card-red')).toBe(true);
  });

  it('should apply black color class for clubs', () => {
    // Given
    const card = createCard('clubs', '3');

    // When
    const element = renderCard(card);

    // Then
    expect(element.classList.contains('card-black')).toBe(true);
  });

  it('should apply black color class for spades', () => {
    // Given
    const card = createCard('spades', '9');

    // When
    const element = renderCard(card);

    // Then
    expect(element.classList.contains('card-black')).toBe(true);
  });
});

describe('renderHand', () => {
  it('should render correct number of cards', () => {
    // Given
    const cards: readonly Card[] = [
      createCard('hearts', 'A'),
      createCard('spades', 'K'),
    ];

    // When
    const element = renderHand(cards);

    // Then
    const cardElements = element.querySelectorAll('.card');
    expect(cardElements).toHaveLength(2);
  });

  it('should render 5 cards for CPU hand', () => {
    // Given
    const cards: readonly Card[] = [
      createCard('hearts', 'A'),
      createCard('spades', 'K'),
      createCard('diamonds', 'Q'),
      createCard('clubs', 'J'),
      createCard('hearts', '10'),
    ];

    // When
    const element = renderHand(cards);

    // Then
    const cardElements = element.querySelectorAll('.card');
    expect(cardElements).toHaveLength(5);
  });

  it('should render face-down cards when faceDown is true', () => {
    // Given
    const cards: readonly Card[] = [
      createCard('hearts', 'A'),
      createCard('spades', 'K'),
    ];

    // When
    const element = renderHand(cards, true);

    // Then
    const cardElements = element.querySelectorAll('.card');
    cardElements.forEach((card) => {
      expect(card.classList.contains('card-facedown')).toBe(true);
    });
  });

  it('should not show rank/suit when face down', () => {
    // Given
    const cards: readonly Card[] = [createCard('hearts', 'A')];

    // When
    const element = renderHand(cards, true);

    // Then
    expect(element.textContent).not.toContain('♥');
    expect(element.textContent).not.toContain('A');
  });

  it('should render face-up cards by default', () => {
    // Given
    const cards: readonly Card[] = [createCard('hearts', 'A')];

    // When
    const element = renderHand(cards, false);

    // Then
    expect(element.textContent).toContain('♥');
    expect(element.textContent).toContain('A');
  });
});

describe('renderBoard', () => {
  it('should render 5 board cards', () => {
    // Given
    const cards: readonly Card[] = [
      createCard('hearts', 'A'),
      createCard('spades', 'K'),
      createCard('diamonds', 'Q'),
      createCard('clubs', 'J'),
      createCard('hearts', '10'),
    ];

    // When
    const element = renderBoard(cards);

    // Then
    const cardElements = element.querySelectorAll('.card');
    expect(cardElements).toHaveLength(5);
  });

  it('should display all cards face-up', () => {
    // Given
    const cards: readonly Card[] = [
      createCard('hearts', '2'),
      createCard('diamonds', '3'),
      createCard('clubs', '4'),
      createCard('spades', '5'),
      createCard('hearts', '6'),
    ];

    // When
    const element = renderBoard(cards);

    // Then
    expect(element.textContent).toContain('♥');
    expect(element.textContent).toContain('♦');
    expect(element.textContent).toContain('♣');
    expect(element.textContent).toContain('♠');
  });
});

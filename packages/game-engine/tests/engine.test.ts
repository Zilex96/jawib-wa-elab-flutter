import { describe, it, expect } from 'vitest';
import {
  createStandardDeck,
  dealInitialHands,
  drawInitialTopCard,
  recycleDiscardPile,
} from '../src/deck.js';
import {
  canPlayCard,
  isWildDrawFourLegal,
  getNextPlayerIndex,
  handleReverseEffect,
  pickBotColor,
  pickBotPlayableCard,
} from '../src/rules.js';
import { calculateHandScore, resolveRoundElimination } from '../src/scoring.js';
import {
  createPlayerQuestionPayload,
  shouldRetireQuestion,
  QuestionBankManager,
} from '../src/question-cycle.js';
import { Card, Question } from '@jawib/shared';

describe('Game Engine - Deck & Dealing', () => {
  it('generates an exact 108-card official deck with proper points distribution', () => {
    const deck = createStandardDeck();
    expect(deck.length).toBe(108);

    // 4 colors * 25 cards = 100 cards, plus 4 wild + 4 wild4 = 108
    const wilds = deck.filter((c) => c.type === 'wild');
    const wild4s = deck.filter((c) => c.type === 'wild4');
    expect(wilds.length).toBe(4);
    expect(wild4s.length).toBe(4);

    // All wilds have 50 points
    expect(wilds.every((c) => c.points === 50)).toBe(true);
    expect(wild4s.every((c) => c.points === 50)).toBe(true);

    // Action cards have 20 points
    const skips = deck.filter((c) => c.type === 'skip');
    const reverses = deck.filter((c) => c.type === 'reverse');
    const draw2s = deck.filter((c) => c.type === 'draw2');
    expect(skips.length).toBe(8);
    expect(reverses.length).toBe(8);
    expect(draw2s.length).toBe(8);
    expect(skips.every((c) => c.points === 20)).toBe(true);
    expect(reverses.every((c) => c.points === 20)).toBe(true);
    expect(draw2s.every((c) => c.points === 20)).toBe(true);

    // Zero cards: 4 total, 0 points
    const zeros = deck.filter((c) => c.type === 'number' && c.value === 0);
    expect(zeros.length).toBe(4);
    expect(zeros.every((c) => c.points === 0)).toBe(true);
  });

  it('deals exactly 7 cards to each player', () => {
    const deck = createStandardDeck();
    const playerIds = ['p1', 'p2', 'p3', 'p4'];
    const { hands, remainingDeck } = dealInitialHands(deck, playerIds, 7);

    expect(hands['p1'].length).toBe(7);
    expect(hands['p2'].length).toBe(7);
    expect(hands['p3'].length).toBe(7);
    expect(hands['p4'].length).toBe(7);
    expect(remainingDeck.length).toBe(108 - 4 * 7);
  });

  it('guarantees that the initial top card is a NUMBER card', () => {
    const deck = createStandardDeck();
    const { topCard, activeColor, remainingDeck } = drawInitialTopCard(deck);

    expect(topCard.type).toBe('number');
    expect(typeof topCard.value).toBe('number');
    expect(['red', 'blue', 'green', 'yellow']).toContain(activeColor);
    expect(remainingDeck.length).toBe(107);
  });

  it('correctly recycles discard pile when draw deck runs out', () => {
    const discardPile: Card[] = [
      { id: 'c1', color: 'red', type: 'number', value: 1, points: 1 },
      { id: 'c2', color: 'blue', type: 'number', value: 2, points: 2 },
      { id: 'c3', color: 'green', type: 'skip', points: 20 }, // top card
    ];

    const { topCard, newDrawDeck, newDiscardPile } = recycleDiscardPile(discardPile);
    expect(topCard.id).toBe('c3');
    expect(newDiscardPile.length).toBe(1);
    expect(newDiscardPile[0].id).toBe('c3');
    expect(newDrawDeck.length).toBe(2);
  });
});

describe('Game Engine - Matching Rules & Challenges', () => {
  const topCardRed5: Card = { id: 'r5', color: 'red', type: 'number', value: 5, points: 5 };

  it('matches by color', () => {
    const red7: Card = { id: 'r7', color: 'red', type: 'number', value: 7, points: 7 };
    expect(canPlayCard(red7, topCardRed5, 'red')).toBe(true);
  });

  it('matches by number across different colors', () => {
    const blue5: Card = { id: 'b5', color: 'blue', type: 'number', value: 5, points: 5 };
    expect(canPlayCard(blue5, topCardRed5, 'red')).toBe(true);
  });

  it('matches by special symbol', () => {
    const topSkip: Card = { id: 'r_s', color: 'red', type: 'skip', points: 20 };
    const blueSkip: Card = { id: 'b_s', color: 'blue', type: 'skip', points: 20 };
    expect(canPlayCard(blueSkip, topSkip, 'red')).toBe(true);
  });

  it('rejects completely non-matching card', () => {
    const yellow3: Card = { id: 'y3', color: 'yellow', type: 'number', value: 3, points: 3 };
    expect(canPlayCard(yellow3, topCardRed5, 'red')).toBe(false);
  });

  it('always allows playing Wild or Wild Draw Four', () => {
    const wild: Card = { id: 'w1', color: 'wild', type: 'wild', points: 50 };
    const wild4: Card = { id: 'w4_1', color: 'wild', type: 'wild4', points: 50 };
    expect(canPlayCard(wild, topCardRed5, 'red')).toBe(true);
    expect(canPlayCard(wild4, topCardRed5, 'red')).toBe(true);
  });

  it('detects illegal bluffing with Wild Draw Four when holding active color', () => {
    const handWithRed: Card[] = [
      { id: 'r1', color: 'red', type: 'number', value: 1, points: 1 },
      { id: 'w4', color: 'wild', type: 'wild4', points: 50 },
    ];
    // Holding red while active color is red -> ILLEGAL
    expect(isWildDrawFourLegal(handWithRed, 'red')).toBe(false);

    const handWithoutRed: Card[] = [
      { id: 'b1', color: 'blue', type: 'number', value: 1, points: 1 },
      { id: 'w4', color: 'wild', type: 'wild4', points: 50 },
    ];
    // Not holding red -> LEGAL
    expect(isWildDrawFourLegal(handWithoutRed, 'red')).toBe(true);
  });

  it('treats Reverse as Skip in a 2-player match', () => {
    const res2p = handleReverseEffect(1, 2);
    expect(res2p.isTwoPlayerSkip).toBe(true);
    expect(res2p.newDirection).toBe(1);

    const res4p = handleReverseEffect(1, 4);
    expect(res4p.isTwoPlayerSkip).toBe(false);
    expect(res4p.newDirection).toBe(-1);
  });

  it('cycles players properly clockwise and counter-clockwise', () => {
    // 4 players (indices 0, 1, 2, 3)
    expect(getNextPlayerIndex(0, 4, 1)).toBe(1);
    expect(getNextPlayerIndex(3, 4, 1)).toBe(0);
    expect(getNextPlayerIndex(0, 4, -1)).toBe(3);
    expect(getNextPlayerIndex(1, 4, -1)).toBe(0);
  });

  it('selects the bot color based on the most frequent color in hand', () => {
    const hand: Card[] = [
      { id: 'b1', color: 'blue', type: 'number', value: 1, points: 1 },
      { id: 'b2', color: 'blue', type: 'number', value: 2, points: 2 },
      { id: 'r1', color: 'red', type: 'number', value: 1, points: 1 },
      { id: 'w1', color: 'wild', type: 'wild', points: 50 },
    ];
    // Blue is 2 cards vs Red 1 card
    expect(pickBotColor(hand)).toBe('blue');
  });

  it('prioritizes attack cards when bot picks a playable card', () => {
    const hand: Card[] = [
      { id: 'r2', color: 'red', type: 'number', value: 2, points: 2 },
      { id: 'r_skip', color: 'red', type: 'skip', points: 20 },
      { id: 'w1', color: 'wild', type: 'wild', points: 50 },
    ];
    const topCard: Card = { id: 'r5', color: 'red', type: 'number', value: 5, points: 5 };
    const chosen = pickBotPlayableCard(hand, topCard, 'red');
    expect(chosen?.type).toBe('skip');
  });
});

describe('Game Engine - Scoring & Elimination', () => {
  it('calculates hand score correctly according to official weights', () => {
    const hand: Card[] = [
      { id: '1', color: 'red', type: 'number', value: 5, points: 5 },
      { id: '2', color: 'blue', type: 'skip', points: 20 },
      { id: '3', color: 'wild', type: 'wild4', points: 50 },
    ];
    // 5 + 20 + 50 = 75
    expect(calculateHandScore(hand)).toBe(75);
  });

  it('eliminates the player with the highest round points, protecting the winner', () => {
    const players = [
      {
        id: 'mohammed',
        name: 'محمد',
        hand: [], // 0 cards, winner!
        isWinner: true,
      },
      {
        id: 'ali',
        name: 'علي',
        hand: [
          { id: 'a1', color: 'red', type: 'number', value: 9, points: 9 },
          { id: 'a2', color: 'blue', type: 'number', value: 10, points: 10 },
        ], // 19 pts
        isWinner: false,
      },
      {
        id: 'hassan',
        name: 'حسن',
        hand: [
          { id: 'h1', color: 'wild', type: 'wild', points: 50 },
          { id: 'h2', color: 'yellow', type: 'number', value: 7, points: 7 },
          { id: 'h3', color: 'green', type: 'number', value: 6, points: 6 },
        ], // 63 pts
        isWinner: false,
      },
      {
        id: 'ahmed',
        name: 'أحمد',
        hand: [
          { id: 'm1', color: 'red', type: 'skip', points: 20 },
          { id: 'm2', color: 'blue', type: 'reverse', points: 20 },
        ], // 40 pts
        isWinner: false,
      },
    ];

    const result = resolveRoundElimination(1, players);
    expect(result.winnerPlayerId).toBe('mohammed');
    expect(result.eliminatedPlayerId).toBe('hassan'); // 63 points eliminated
    expect(result.remainingPlayerCount).toBe(3);
    expect(result.isFinalRound).toBe(false);
  });

  it('breaks ties by eliminating the player with MORE cards in hand', () => {
    const players = [
      { id: 'p_winner', name: 'الفائز', hand: [], isWinner: true },
      {
        id: 'p_tied_few_cards',
        name: 'لاعب 1',
        hand: [{ id: 'w1', color: 'wild', type: 'wild', points: 50 }], // 50 pts, 1 card
        isWinner: false,
      },
      {
        id: 'p_tied_more_cards',
        name: 'لاعب 2',
        hand: [
          { id: 's1', color: 'red', type: 'skip', points: 20 },
          { id: 's2', color: 'blue', type: 'skip', points: 20 },
          { id: 'n1', color: 'yellow', type: 'number', value: 10, points: 10 },
        ], // 50 pts, 3 cards
        isWinner: false,
      },
    ];

    const result = resolveRoundElimination(1, players);
    // Both tied at 50 pts, but player 2 has 3 cards vs 1 card -> player 2 eliminated!
    expect(result.eliminatedPlayerId).toBe('p_tied_more_cards');
  });
});

describe('Game Engine - Question Flow & Retirement', () => {
  const sampleQuestion: Question = {
    id: 'q1',
    categoryId: 'social_history',
    language: 'ar',
    difficulty: 'medium',
    prompt: 'ما هي عاصمة الدولة الأموية؟',
    options: [
      { id: 'opt_1', text: 'دمشق' },
      { id: 'opt_2', text: 'بغداد' },
      { id: 'opt_3', text: 'الكوفة' },
      { id: 'opt_4', text: 'القاهرة' },
    ],
    correctOptionId: 'opt_1',
    explanation: 'اتخذ الأمويون دمشق عاصمة لخلافتهم عام 661م.',
    sourceReference: 'تاريخ الطبري',
    mediaType: 'text',
    status: 'published',
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it('sanitizes player payload without leaking correctOptionId or explanation', () => {
    const payload = createPlayerQuestionPayload(sampleQuestion, 'الاجتماعيات والتاريخ');
    expect(payload.questionId).toBe('q1');
    expect(payload.prompt).toBe('ما هي عاصمة الدولة الأموية؟');
    expect(payload.options.length).toBe(4);
    // Ensure payload object does not contain private answer keys
    expect((payload as any).correctOptionId).toBeUndefined();
    expect((payload as any).explanation).toBeUndefined();
    expect((payload as any).sourceReference).toBeUndefined();
  });

  it('retires the question when all active circle players have failed it once', () => {
    const failedPlayers = new Set<string>(['p1', 'p2']);
    const activePlayers = ['p1', 'p2', 'p3'];

    // p3 has not failed it yet
    expect(shouldRetireQuestion(failedPlayers, activePlayers)).toBe(false);

    failedPlayers.add('p3');
    // All active players failed it -> Retire question!
    expect(shouldRetireQuestion(failedPlayers, activePlayers)).toBe(true);
  });

  it('balances question category selection across rounds', () => {
    const q1: Question = { ...sampleQuestion, id: 'q1', categoryId: 'cat_a' };
    const q2: Question = { ...sampleQuestion, id: 'q2', categoryId: 'cat_b' };
    const q3: Question = { ...sampleQuestion, id: 'q3', categoryId: 'cat_a' };
    const q4: Question = { ...sampleQuestion, id: 'q4', categoryId: 'cat_b' };

    const bank = new QuestionBankManager([q1, q2, q3, q4]);
    const first = bank.selectNextQuestion(['cat_a', 'cat_b']);
    expect(first?.categoryId).toBe('cat_a');
    bank.consumeQuestion(first!.id);

    const second = bank.selectNextQuestion(['cat_a', 'cat_b']);
    expect(second?.categoryId).toBe('cat_b');
  });
});

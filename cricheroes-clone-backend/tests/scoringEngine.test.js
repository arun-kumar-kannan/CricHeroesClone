const {
  normalizeDeliveryInput,
  computeInningsState,
  formatOversDisplay,
} = require('../src/services/scoringEngine');

describe('scoringEngine.normalizeDeliveryInput', () => {
  test('a normal scoring delivery (extraType None) maps runs to runsOffBat', () => {
    const result = normalizeDeliveryInput({ runs: 4, extraType: 'None' });
    expect(result).toMatchObject({
      runsOffBat: 4,
      extraRuns: 0,
      isLegal: true,
      totalRuns: 4,
    });
  });

  test('a Wide adds the automatic 1 penalty run on top of any runs run', () => {
    const result = normalizeDeliveryInput({ runs: 2, extraType: 'Wide' });
    expect(result).toMatchObject({
      runsOffBat: 0,
      extraRuns: 3, // 1 automatic + 2 run
      isLegal: false,
      totalRuns: 3,
    });
  });

  test('a bare Wide with no runs run is still 1 extra run and does not count as a legal ball', () => {
    const result = normalizeDeliveryInput({ runs: 0, extraType: 'Wide' });
    expect(result.totalRuns).toBe(1);
    expect(result.isLegal).toBe(false);
  });

  test('a NoBall lets the batter score off the bat plus the automatic 1 penalty', () => {
    const result = normalizeDeliveryInput({ runs: 4, extraType: 'NoBall' });
    expect(result).toMatchObject({
      runsOffBat: 4,
      extraRuns: 1,
      isLegal: false,
      totalRuns: 5,
    });
  });

  test('Bye/LegBye deliveries are legal balls and carry no runsOffBat', () => {
    const bye = normalizeDeliveryInput({ runs: 2, extraType: 'Bye' });
    expect(bye).toMatchObject({ runsOffBat: 0, extraRuns: 2, isLegal: true, totalRuns: 2 });

    const legBye = normalizeDeliveryInput({ runs: 1, extraType: 'LegBye' });
    expect(legBye).toMatchObject({ runsOffBat: 0, extraRuns: 1, isLegal: true, totalRuns: 1 });
  });

  test('rejects runs outside the 0-6 range', () => {
    expect(() => normalizeDeliveryInput({ runs: 7, extraType: 'None' })).toThrow();
    expect(() => normalizeDeliveryInput({ runs: -1, extraType: 'None' })).toThrow();
  });

  test('rejects an unknown extraType', () => {
    expect(() => normalizeDeliveryInput({ runs: 1, extraType: 'Overthrow' })).toThrow();
  });

  test('requires a dismissalType when isWicket is true', () => {
    expect(() => normalizeDeliveryInput({ runs: 0, extraType: 'None', isWicket: true })).toThrow();
  });

  test('rejects a dismissal type that is not legally possible on a Wide', () => {
    expect(() =>
      normalizeDeliveryInput({
        runs: 0,
        extraType: 'Wide',
        isWicket: true,
        dismissalType: 'Bowled',
      })
    ).toThrow();
  });

  test('allows Stumped on a Wide (legally possible)', () => {
    const result = normalizeDeliveryInput({
      runs: 0,
      extraType: 'Wide',
      isWicket: true,
      dismissalType: 'Stumped',
    });
    expect(result.isWicket).toBe(true);
    expect(result.dismissalType).toBe('Stumped');
  });

  test('rejects Caught on a NoBall (only RunOut/Other legally possible)', () => {
    expect(() =>
      normalizeDeliveryInput({
        runs: 0,
        extraType: 'NoBall',
        isWicket: true,
        dismissalType: 'Caught',
      })
    ).toThrow();
  });
});

describe('scoringEngine.formatOversDisplay', () => {
  test.each([
    [0, 0],
    [1, 0.1],
    [5, 0.5],
    [6, 1],
    [7, 1.1],
    [79, 13.1],
  ])('formatOversDisplay(%i legal balls) === %s', (balls, expected) => {
    expect(formatOversDisplay(balls)).toBe(expected);
  });
});

/** Builds a minimal fake delivery matching what computeInningsState expects. */
const ball = (overrides) => ({
  striker: 'A',
  nonStriker: 'B',
  bowler: 'X',
  runsOffBat: 0,
  extraType: 'None',
  extraRuns: 0,
  totalRuns: 0,
  isWicket: false,
  dismissalType: null,
  dismissedPlayer: null,
  isLegal: true,
  ...overrides,
});

describe('scoringEngine.computeInningsState (replay)', () => {
  test('accumulates score and legal ball count across a simple over', () => {
    const deliveries = [
      ball({ runsOffBat: 1, totalRuns: 1 }),
      ball({ runsOffBat: 4, totalRuns: 4 }),
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 6, totalRuns: 6 }),
      ball({ runsOffBat: 2, totalRuns: 2 }),
      ball({ runsOffBat: 1, totalRuns: 1 }),
    ];
    const state = computeInningsState(deliveries, 11);
    expect(state.score).toBe(14);
    expect(state.legalBallsBowled).toBe(6);
    expect(state.overs).toBe(1); // exactly one over completed
  });

  test('odd runs off the bat rotate the strike', () => {
    const deliveries = [ball({ runsOffBat: 1, totalRuns: 1 })];
    const state = computeInningsState(deliveries, 11);
    // A was striker, B non-striker; 1 run rotates them.
    expect(state.strikerId).toBe('B');
    expect(state.nonStrikerId).toBe('A');
  });

  test('even runs off the bat do NOT rotate the strike', () => {
    const deliveries = [ball({ runsOffBat: 4, totalRuns: 4 })];
    const state = computeInningsState(deliveries, 11);
    expect(state.strikerId).toBe('A');
    expect(state.nonStrikerId).toBe('B');
  });

  test('completing an over swaps ends regardless of the last ball parity', () => {
    const deliveries = [
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 0, totalRuns: 0 }),
      ball({ runsOffBat: 0, totalRuns: 0 }), // over complete, even last-ball runs (0)
    ];
    const state = computeInningsState(deliveries, 11);
    // Ends change after the over even though the last ball was 0 (even) runs.
    expect(state.strikerId).toBe('B');
    expect(state.nonStrikerId).toBe('A');
    expect(state.previousBowlerId).toBe('X');
    expect(state.currentBowlerId).toBeNull(); // must be re-set via PUT /bowler
  });

  test('a wide does not consume a legal ball', () => {
    const deliveries = [ball({ extraType: 'Wide', extraRuns: 1, totalRuns: 1, isLegal: false })];
    const state = computeInningsState(deliveries, 11);
    expect(state.legalBallsBowled).toBe(0);
    expect(state.score).toBe(1);
  });

  test('a wicket clears the dismissed batter slot, requiring a new batsman to be set', () => {
    const deliveries = [
      ball({ isWicket: true, dismissalType: 'Bowled', dismissedPlayer: 'A' }),
    ];
    const state = computeInningsState(deliveries, 11);
    expect(state.strikerId).toBeNull();
    expect(state.nonStrikerId).toBe('B');
    expect(state.wickets).toBe(1);
  });

  test('all-out is detected once wickets reach squadSize - 1', () => {
    const deliveries = Array.from({ length: 10 }, (_, i) =>
      ball({ isWicket: true, dismissalType: 'Bowled', dismissedPlayer: i % 2 === 0 ? 'A' : 'B', striker: 'A', nonStriker: 'B' })
    );
    const state = computeInningsState(deliveries, 11);
    expect(state.wickets).toBe(10);
    expect(state.isAllOut).toBe(true);
  });
});

(() => {
  'use strict';

  const roundsPerGame = 3;

  function record(pair, scores) {
    return {roles: pair.map(role => role.points ? role.formula : '役なし'), scores: [...scores]};
  }

  function totals(rounds) {
    const scores = [0, 0];
    for (const {scores: [left, right]} of rounds) {
      scores[0] += left;
      scores[1] += right;
    }
    return scores;
  }

  function forSeat(rounds, seat) {
    if (seat === 0) return rounds.slice();
    return rounds.map(({roles, scores}) => ({
      roles: [roles[1], roles[0]], scores: [scores[1], scores[0]]
    }));
  }

  const complete = rounds => rounds.length >= roundsPerGame;
  const nextAction = rounds => complete(rounds) ? 'rematch' : 'next-round';
  const nextRounds = rounds => complete(rounds) ? [] : rounds.slice();

  function countElements(symbols) {
    const counts = new Map();
    for (const symbol of symbols) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
    return counts;
  }

  function observeMaterials(known, symbols) {
    for (const [symbol, count] of countElements(symbols)) {
      known.set(symbol, Math.max(count, known.get(symbol) ?? 0));
    }
  }

  function observeExchange(known, {discarded, taken}) {
    if (known.has(discarded)) {
      const count = known.get(discarded) - 1;
      if (count) known.set(discarded, count);
      else known.delete(discarded);
    }
    if (taken) known.set(taken, (known.get(taken) ?? 0) + 1);
  }

  function knownHand(known, materials) {
    const visible = countElements(materials);
    return [...known].flatMap(([symbol, count]) => {
      const hidden = count - (visible.get(symbol) ?? 0);
      return hidden > 0 ? [{symbol, count: hidden}] : [];
    });
  }

  window.ElementBattleMatch = {
    roundsPerGame, record, totals, forSeat, complete, nextAction, nextRounds,
    observeMaterials, observeExchange, knownHand
  };
})();

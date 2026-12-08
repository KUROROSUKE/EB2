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

  window.ElementBattleMatch = {roundsPerGame, record, totals, forSeat, complete, nextAction, nextRounds};
})();

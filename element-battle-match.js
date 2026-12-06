(() => {
  'use strict';

  const roundsPerGame = 3;

  function record(pair, scores) {
    return {roles: pair.map(role => role.points ? role.formula : '役なし'), scores: [...scores]};
  }

  function standing(rounds) {
    const wins = [0, 0];
    let draws = 0;
    for (const {scores: [left, right]} of rounds) {
      if (left === right) draws++;
      else wins[left > right ? 0 : 1]++;
    }
    return {wins, draws};
  }

  function forSeat(rounds, seat) {
    if (seat === 0) return rounds.slice();
    return rounds.map(({roles, scores}) => ({roles: [roles[1], roles[0]], scores: [scores[1], scores[0]]}));
  }

  const complete = rounds => rounds.length >= roundsPerGame;
  const nextAction = rounds => complete(rounds) ? 'rematch' : 'next-round';
  const nextRounds = rounds => complete(rounds) ? [] : rounds.slice();

  window.ElementBattleMatch = {roundsPerGame, record, standing, forSeat, complete, nextAction, nextRounds};
})();

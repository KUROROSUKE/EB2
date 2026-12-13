(() => {
  'use strict';

  const budgets = {
    standard: {rolesPerKind: 2, cuts: 3, samples: 20, milliseconds: 100},
    advanced: {rolesPerKind: 4, cuts: 6, samples: 48, milliseconds: 220}
  };
  const signature = cards => [...cards].sort().join('|');
  const reserve = (hand, cut) => hand.filter((_, index) => index !== cut);
  const bonus = (role, element) => role.recipe[element] ? 1.5 : 1;
  const affinity = (role, other) => role.points && other.points && role.beats.includes(other.formula) ? 1.6 : 1;
  const guards = (role, passed) => role.points > 0 && passed === role.materialKey;
  const familiarity = role => role.minSet === 'extended' ? 1.2 : role.minSet === 'standard' ? 1.1 : 1;
  const normalizeFormula = value => String(value).normalize('NFKC').replace(/[\s.∙⋅]/g, '').replace(/・/g, '·');
  function scoreProfiles(discovered = null, hintUsed = []) {
    return [0, 1].map(seat => ({
      discovered: seat === 0 ? discovered : null,
      hintUsed: hintUsed[seat] === true
    }));
  }
  function roleModifiers(role, profile) {
    const key = role.points > 0 && profile ? normalizeFormula(role.formula) : '';
    return {
      discovery: key && profile.discovered && !profile.discovered.has(key) ? 2 : 1,
      hint: profile?.hintUsed ? 1 / 1.5 : 1
    };
  }
  function roleBase(role, element, fused, profile) {
    const modifiers = roleModifiers(role, profile);
    return role.points * familiarity(role) * bonus(role, element) * modifiers.discovery * modifiers.hint / (fused ? 1.2 : 1);
  }
  function canDeclare(ownMoves, declarationStart) {
    return ownMoves >= declarationStart;
  }
  function exchangeEnd(ownMoves, otherMoves, stockCount, limit, passStreak = 0) {
    if (ownMoves === limit && otherMoves === limit) return 'limit';
    if (passStreak >= 2) return 'passes';
    return stockCount === 0 ? 'stock' : null;
  }

  function scoreFactors(pair, element, caller, kind, passed, profiles = []) {
    const reply = 1 - caller;
    const hasReply = kind !== 'draw' && pair[reply].points > 0;
    const protectedRole = hasReply && guards(pair[reply], passed[reply]);
    const fusion = [1, 1], response = [1, 1];
    const modifiers = pair.map((role, index) => roleModifiers(role, profiles[index]));
    if (kind === 'fusion') fusion[caller] = 1 / 1.2;
    if (hasReply && !protectedRole) response[reply] = 1 / 1.5;
    return {
      familiarities: pair.map(familiarity),
      bonuses: pair.map(role => bonus(role, element)),
      discoveries: modifiers.map(modifier => modifier.discovery),
      hints: modifiers.map(modifier => modifier.hint),
      fusion, response, hasReply, protectedRole,
      matchup: pair.map((role, index) => affinity(role, pair[1 - index]))
    };
  }
  function roundScores(pair, element, caller, kind, passed, profiles, quiz = []) {
    const {familiarities, bonuses, discoveries, hints, fusion, response, matchup} = scoreFactors(pair, element, caller, kind, passed, profiles);
    return pair.map((role, index) => Math.round(
      role.points * familiarities[index] * bonuses[index] * discoveries[index] * hints[index] * fusion[index] * response[index] * matchup[index] *
      (quiz[index]?.other===true ? 1.2 : 1) * (quiz[index]?.own===false ? 1/1.2 : 1)
    ));
  }
  function finalMargin(pair, element, caller, kind, passed, profiles) {
    const [first, second] = roundScores(pair, element, caller, kind, passed, profiles);
    return first - second;
  }

  function create({roles, none, deckCounts, handSize, declarationStart, limit}) {
    const recipes = roles.map(role => ({role, requirements: Object.entries(role.recipe)}));
    const exact = new Map(roles.map(role => [role.materialKey, role]));
    const mayDeclare = ownMoves => canDeclare(ownMoves, declarationStart);
    const elements = Object.keys(deckCounts).sort();
    const deckSize = Object.values(deckCounts).reduce((sum, count) => sum + count, 0);
    const normalized = (value, scale) => Math.min(1, value / scale);
    function decisionInputs(task, {materials, opponentMaterials, field, element, last, moves, otherMoves, stockCount, profiles = []}) {
      const ownRole = exact.get(signature(materials)) ?? none;
      const otherRole = exact.get(signature(opponentMaterials)) ?? none;
      const ownScore = roleBase(ownRole, element, false, profiles[0]);
      const otherScore = roleBase(otherRole, element, false, profiles[1]);
      const common = [
        normalized(moves, limit), normalized(otherMoves, limit), normalized(stockCount, deckSize),
        normalized(materials.length, handSize), normalized(opponentMaterials.length, handSize),
        normalized(ownScore, 140), normalized(otherScore, 140), Math.tanh((ownScore - otherScore) / 40),
        Number(affinity(ownRole, otherRole) > 1), Number(affinity(otherRole, ownRole) > 1),
        Number(field.includes(element)), Number(last === element)
      ];
      function option(active, symbol = null) {
        const extendsRole = symbol ? exact.get(signature([...materials, symbol])) : null;
        return [
          ...common.map(value => active ? value : -value),
          Number(active), Number(symbol === element), Number(Boolean(symbol) && materials.includes(symbol)),
          normalized(extendsRole ? roleBase(extendsRole, element, false, profiles[0]) : 0, 140),
          Number(Boolean(symbol) && symbol === last),
          ...elements.map(item => Number(item === symbol))
        ];
      }
      return task === 'refine' ? [option(false), option(true)]
        : [option(false), ...field.map(symbol => option(true, symbol))];
    }

    function unseenCards(view) {
      const counts = {...deckCounts};
      const known = [...view.hand, ...view.opponentMaterials, ...view.field, view.bonusElement,
        ...view.discards.map(record => record.symbol)];
      for (const symbol of known) {
        if (!counts[symbol]) return null;
        counts[symbol]--;
      }
      const pool = Object.entries(counts).flatMap(([symbol, count]) => Array(count).fill(symbol));
      return pool.length === view.stockCount + handSize - view.opponentMaterials.length ? pool : null;
    }

    function sampleWorld(pool, exposed, random) {
      const cards = [...pool];
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      const missing = handSize - exposed.length;
      const opponent = [...exposed, ...cards.slice(0, missing)];
      for (let i = opponent.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [opponent[i], opponent[j]] = [opponent[j], opponent[i]];
      }
      return {
        opponent, stock: cards.slice(missing),
        takeRolls: Array.from({length: limit}, () => random())
      };
    }

    function forBonus(element, profiles = []) {
      const base = [0, 1].map(seat => new Map(recipes.map(({role}) => [role, roleBase(role, element, false, profiles[seat])])));
      const caches = [new Map(), new Map()];
      function handInfo(hand, seat) {
        const cache = caches[seat], values = base[seat];
        const key = signature(hand);
        if (cache.has(key)) return cache.get(key);
        const counts = {};
        for (const symbol of hand) counts[symbol] = (counts[symbol] ?? 0) + 1;
        const legal = [];
        let best = none, made = 0, near = 0;
        for (const {role, requirements} of recipes) {
          let missing = 0;
          for (const [symbol, quantity] of requirements) {
            missing += Math.max(0, quantity - (counts[symbol] ?? 0));
            if (missing > 1) break;
          }
          if (missing === 0) {
            legal.push(role);
            if (values.get(role) > made) {made = values.get(role); best = role;}
          } else if (missing === 1) {
            near = Math.max(near, values.get(role));
          }
        }
        const info = {legal, best, value: made + .18 * near};
        cache.set(key, info);
        return info;
      }

      function rankDeclarations(hand, loan, perKind, seat) {
        const values = base[seat];
        const refine = handInfo(hand, seat).legal.slice().sort((a, b) => values.get(b) - values.get(a)).slice(0, perKind);
        const fuse = loan
          ? handInfo([...hand, loan], seat).legal.filter(role => role.recipe[loan])
            .sort((a, b) => values.get(b) - values.get(a)).slice(0, perKind)
          : [];
        return [
          ...refine.map(role => ({kind: 'refine', role, score: values.get(role)})),
          ...fuse.map(role => ({kind: 'fusion', role, score: values.get(role) / 1.2}))
        ].sort((a, b) => b.score - a.score);
      }

      function rankCuts(hand, opponentMaterials, seat) {
        const cuts = [], seen = new Set();
        hand.forEach((symbol, cut) => {
          if (seen.has(symbol)) return;
          seen.add(symbol);
          const offered = exact.get(signature([...opponentMaterials, symbol]));
          const penalty = offered ? Math.min(3, offered.points / 8) : 0;
          cuts.push({kind: 'exchange', cut, score: handInfo(reserve(hand, cut), seat).value - penalty});
        });
        return cuts.sort((a, b) => b.score - a.score);
      }

      function chooseDraw(rest, drawn, field, seat = 0) {
        let slot = null, best = handInfo([...rest, drawn], seat).value;
        field.forEach((symbol, index) => {
          const value = handInfo([...rest, symbol], seat).value - .25;
          if (value > best) {best = value; slot = index;}
        });
        return slot;
      }

      function bestReply(hand, passed, callerRole, kind, caller = 1) {
        const defender = 1 - caller, orderedProfiles = [profiles[caller], profiles[defender]];
        let role = none, margin = -Infinity;
        for (const candidate of [...handInfo(hand, defender).legal, none]) {
          const difference = -finalMargin([callerRole, candidate], element, 0, kind, ['', passed], orderedProfiles);
          if (difference > margin) {margin = difference; role = candidate;}
        }
        return {role, margin};
      }

      function baselineDeclaration(declarations, moves) {
        const choice = declarations[0];
        return choice && (moves >= 7 || (moves === 6 && choice.score >= 64)) ? choice : null;
      }

      function publishBest(player, seat) {
        const role = handInfo(player.hand, seat).best;
        player.passed = role.materialKey ?? '';
        player.materials = Object.entries(role.recipe).flatMap(([symbol, count]) => Array(count).fill(symbol));
      }

      function rollout(view, world, opening, model) {
        const players = [
          {hand: [...view.hand], materials: view.materials, passed: view.passed[0], moves: view.moves[0]},
          {hand: [...world.opponent], materials: view.opponentMaterials, passed: view.passed[1], moves: view.moves[1]}
        ];
        const field = [...view.field], stock = [...world.stock];
        const outcome = {remaining: 1, win: 0, margin: 0};
        function settle(margin, probability = 1) {
          const matchMargin = (view.matchLead ?? 0) + margin;
          const win = matchMargin > 0 ? 1 : matchMargin === 0 ? .5 : 0;
          const weight = outcome.remaining * probability;
          outcome.win += weight * win;
          outcome.margin += weight * margin;
          outcome.remaining -= weight;
        }
        let last = view.discards.at(-1)?.symbol, seat = 0, passStreak = view.passStreak ?? 0;
        const remainingTurns = 2 * limit - view.moves[0] - view.moves[1];
        const remaining = remainingTurns + 2;
        for (let turn = 0; turn < remaining; turn++, seat = 1 - seat) {
          const own = players[seat], other = players[1 - seat];
          if (exchangeEnd(own.moves, other.moves, stock.length, limit, passStreak)) break;
          const canExchange = own.moves < limit;
          const inputs = (task, materials = own.materials) => decisionInputs(task, {
            materials, opponentMaterials: other.materials, field, element, last,
            moves: own.moves, otherMoves: other.moves, stockCount: stock.length,
            profiles: [profiles[seat], profiles[1 - seat]]
          });
          let action;
          if (turn === 0) {
            action = opening;
          } else if (mayDeclare(own.moves)) {
            const exposed = seat === 1 && canExchange ? exact.get(signature(own.materials)) : null;
            if (exposed) {
              // A declaration ends the round. Continue the exchange branch with the remaining probability.
              const {margin} = bestReply(other.hand, other.passed, exposed, 'refine', seat);
              const prior = own.moves >= 7 ? .75 : .35;
              const prediction = model?.predict('refine', inputs('refine'));
              const probability = prediction ? prior + prediction.weight * (prediction.probabilities[1] - prior) : prior;
              settle(margin, probability);
            } else {
              action = baselineDeclaration(rankDeclarations(own.hand, passStreak ? null : last, 1, seat), own.moves);
            }
          }

          if (action?.role) {
            const reply = bestReply(other.hand, other.passed, action.role, action.kind, seat);
            settle(seat === 0 ? -reply.margin : reply.margin);
            return outcome;
          }

          if (!canExchange || action?.kind === 'pass') {
            publishBest(own, seat);
            if (canExchange) own.moves++;
            passStreak++;
            continue;
          }

          const cut = (action ?? rankCuts(own.hand, other.materials, seat)[0]).cut;
          last = own.hand[cut];
          const rest = reserve(own.hand, cut), drawn = stock.pop();
          let slot = chooseDraw(rest, drawn, field, seat);
          if (seat === 1 && model?.count('take')) {
            const used = own.materials.filter(symbol => symbol === last).length;
            const copiesLeft = rest.filter(symbol => symbol === last).length;
            const marked = own.materials.lastIndexOf(last);
            const remainingMaterials = copiesLeft < used ? reserve(own.materials, marked) : own.materials;
            const {probabilities, weight} = model.predict('take', inputs('take', remainingMaterials));
            const roll = world.takeRolls[own.moves];
            if (roll < weight) {
              let target = roll / weight, choice = 0;
              while (choice < probabilities.length - 1 && target >= probabilities[choice]) {
                target -= probabilities[choice++];
              }
              slot = choice === 0 ? null : choice - 1;
            }
          }
          own.hand[cut] = slot === null ? drawn : field[slot];
          if (slot !== null) field[slot] = drawn;
          own.moves++;
          passStreak = 0;
          publishBest(own, seat);
        }

        // At the forced finish, the final CPU materials are visible before the human chooses.
        const cpuRole = handInfo(players[0].hand, 0).best;
        settle(-bestReply(players[1].hand, players[1].passed, cpuRole, 'draw', 0).margin);
        return outcome;
      }

      function chooseAction(view, level, model, random = Math.random) {
        const moves = view.moves[0];
        const budget = budgets[level];
        const legal = mayDeclare(moves);
        const last = view.discards.at(-1);
        const loan = !view.passStreak && last?.owner === 'you' ? last.symbol : null;
        const declarations = legal ? rankDeclarations(view.hand, loan, budget?.rolesPerKind ?? 1, 0) : [];
        const canExchange = moves < limit;
        const alternatives = canExchange ? rankCuts(view.hand, view.opponentMaterials, 0) : [{kind: 'pass'}];
        const fallback = baselineDeclaration(declarations, moves) ?? alternatives[0];
        const fallbackResult = {action: fallback, standardAction: fallback};
        if (!budget || !legal) return fallbackResult;
        const candidates = [
          fallback, ...[...declarations, ...alternatives.slice(0, budget.cuts)].filter(action => action !== fallback)
        ];
        if (candidates.length < 2) return fallbackResult;
        const pool = unseenCards(view);
        if (!pool) return fallbackResult;

        const models = model?.hasExperience ? [null, model] : [null];
        const tallies = candidates.map(action => ({action, scores: models.map(() => ({win: 0, margin: 0}))}));
        const deadline = performance.now() + budget.milliseconds;
        for (let sample = 0; sample < budget.samples && performance.now() < deadline; sample++) {
          const world = sampleWorld(pool, view.opponentMaterials, random);
          const outcomes = [];
          for (const action of candidates) {
            if (performance.now() >= deadline) break;
            outcomes.push(models.map(playerModel => rollout(view, world, action, playerModel)));
          }
          // Drop partial batches so every move is judged on the same sampled deals.
          if (outcomes.length !== candidates.length) break;
          outcomes.forEach((candidate, index) => {
            candidate.forEach((outcome, modelIndex) => {
              const tally = tallies[index].scores[modelIndex];
              tally.win += outcome.win;
              tally.margin += outcome.margin;
            });
          });
        }
        function bestAction(modelIndex) {
          return tallies.reduce((best, entry) => {
            const score = entry.scores[modelIndex], previous = best.scores[modelIndex];
            const winAdvantage = score.win - previous.win, pointAdvantage = score.margin - previous.margin;
            const finalRound = view.matchLead != null;
            const primary = finalRound ? winAdvantage : pointAdvantage;
            const tiebreaker = finalRound ? pointAdvantage : winAdvantage;
            if (primary > 1e-9 || (Math.abs(primary) <= 1e-9 && tiebreaker > 1e-9)) return entry;
            return best;
          }).action;
        }
        return {action: bestAction(models.length - 1), standardAction: bestAction(0)};
      }

      return {chooseAction, chooseDraw, bestReply};
    }
    return {forBonus, decisionInputs, inputSize: 17 + elements.length};
  }

  window.ElementBattleCpu = {
    create, normalizeFormula, scoreProfiles, roleModifiers, scoreFactors, roundScores, roleBase, familiarity, affinity, guards, canDeclare, exchangeEnd
  };
})();

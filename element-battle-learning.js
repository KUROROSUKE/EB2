(() => {
  'use strict';

  const hiddenSize = 12;
  const replayLimit = 120;
  const predictionLimit = 30;
  const tasks = ['refine', 'take'];
  const zeroes = size => Array(size).fill(0);

  function create(inputSize, saved, random = Math.random) {
    const weightCount = (inputSize + 2) * hiddenSize;
    const heads = Object.fromEntries(tasks.map(task => {
      const data = saved?.version === 1 ? saved[task] : null;
      const validWeights = Array.isArray(data?.weights) && data.weights.length === weightCount
        && data.weights.every(value => Number.isFinite(value) && Math.abs(value) <= 8);
      const weights = validWeights ? [...data.weights] : Array.from({length: weightCount}, () => .35 * (2 * random() - 1));
      const examples = (validWeights && Array.isArray(data.examples) ? data.examples.slice(-replayLimit) : [])
        .filter(example => validExample(task, example));
      const predictions = (validWeights && Array.isArray(data.predictions) ? data.predictions.slice(-predictionLimit) : [])
        .filter(hit => typeof hit === 'boolean');
      return [task, {weights, examples, predictions}];
    }));

    function validExample(task, example) {
      const {options, choice} = example ?? {};
      const maxOptions = task === 'refine' ? 2 : 4;
      return Array.isArray(options) && options.length >= 2 && options.length <= maxOptions
        && Number.isInteger(choice) && choice >= 0 && choice < options.length
        && options.every(row => Array.isArray(row) && row.length === inputSize
          && row.every(value => Number.isFinite(value) && Math.abs(value) <= 1));
    }

    function forward(weights, options) {
      const hidden = [], logits = [];
      for (const input of options) {
        const activations = zeroes(hiddenSize);
        let logit = 0;
        for (let unit = 0; unit < hiddenSize; unit++) {
          const start = unit * (inputSize + 2);
          let activation = weights[start + inputSize];
          for (let i = 0; i < inputSize; i++) activation += input[i] * weights[start + i];
          activations[unit] = Math.tanh(activation);
          logit += activations[unit] * weights[start + inputSize + 1];
        }
        hidden.push(activations);
        logits.push(logit);
      }
      const peak = Math.max(...logits);
      const exponentials = logits.map(value => Math.exp(value - peak));
      const total = exponentials.reduce((sum, value) => sum + value, 0);
      return {hidden, probabilities: exponentials.map(value => value / total)};
    }

    function gradient(weights, example, changes) {
      const {hidden, probabilities} = forward(weights, example.options);
      example.options.forEach((input, action) => {
        const error = probabilities[action] - Number(action === example.choice);
        for (let unit = 0; unit < hiddenSize; unit++) {
          const start = unit * (inputSize + 2);
          const h = hidden[action][unit];
          const derivative = error * weights[start + inputSize + 1] * (1 - h * h);
          for (let i = 0; i < inputSize; i++) changes[start + i] += derivative * input[i];
          changes[start + inputSize] += derivative;
          changes[start + inputSize + 1] += error * h;
        }
      });
    }

    function observe(task, options, choice) {
      const example = {options, choice};
      if (!validExample(task, example)) return false;
      const {weights, examples, predictions} = heads[task];
      if (examples.length) {
        const {probabilities} = forward(weights, options);
        // Measure the prediction before this choice can change the weights.
        predictions.push(probabilities.indexOf(Math.max(...probabilities)) === choice);
        if (predictions.length > predictionLimit) predictions.shift();
      }
      examples.push(example);
      if (examples.length > replayLimit) examples.shift();
      // Revisit earlier choices so the last click does not dominate the model.
      for (let step = 0; step < 4; step++) {
        const changes = zeroes(weightCount);
        const previous = Math.min(7, examples.length - 1);
        gradient(weights, example, changes);
        for (let i = 0; i < previous; i++) {
          const replay = examples[Math.floor(random() * (examples.length - 1))];
          gradient(weights, replay, changes);
        }
        for (let i = 0; i < weights.length; i++) {
          const updated = weights[i] - .12 * (changes[i] / (previous + 1) + .002 * weights[i]);
          weights[i] = Math.max(-8, Math.min(8, updated));
        }
      }
      return true;
    }

    function predict(task, options) {
      const {weights, examples} = heads[task];
      if (!examples.length) return null;
      return {probabilities: forward(weights, options).probabilities, weight: examples.length / (examples.length + 12)};
    }
    function predictionStats(task) {
      const {predictions} = heads[task];
      return {hits: predictions.filter(Boolean).length, total: predictions.length};
    }

    return {
      get hasExperience() {return tasks.some(task => heads[task].examples.length > 0);},
      count: task => heads[task].examples.length,
      predict, observe, predictionStats,
      save: () => ({version: 1, refine: heads.refine, take: heads.take})
    };
  }

  window.ElementBattleLearning = {create};
})();

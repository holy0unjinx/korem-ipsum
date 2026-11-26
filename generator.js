(function (root) {
  'use strict';
  const count = text => {
    let length = 0;
    for (const character of text) length++;
    return length;
  };
  const cache = new WeakMap();
  function prepare(sentences) {
    let prepared = cache.get(sentences);
    if (!prepared) {
      const unique = [...new Set(sentences)];
      prepared = { unique, lengths: new Map(unique.map(text => [text, count(text)])) };
      cache.set(sentences, prepared);
    }
    return prepared;
  }
  const randomIndex = n => {
    // Rejection sampling avoids modulo bias.
    const range = 0x100000000;
    const limit = range - range % n;
    const buffer = new Uint32Array(1);
    do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
    return buffer[0] % n;
  };

  function bySentences(sentences, amount, random = randomIndex) {
    const pool = prepare(sentences).unique.slice();
    const n = Math.min(amount, pool.length);
    for (let i = 0; i < n; i++) {
      const j = i + random(pool.length - i);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, n);
  }

  function byCharacters(sentences, target, random = randomIndex) {
    const { unique, lengths } = prepare(sentences);
    // Shuffle afresh on every call; cached lengths never fix selection or order.
    const pool = bySentences(sentences, unique.length, random);
    const selected = [];
    const remaining = [];
    let length = 0;
    for (const text of pool) {
      const next = length + (selected.length ? 1 : 0) + lengths.get(text);
      if (next <= target) {
        selected.push(text);
        length = next;
        if (length === target) return selected;
      } else {
        remaining.push(text);
      }
    }
    // Choose the closest final whole sentence, including a small overshoot
    // when that is nearer than the current under-target result.
    let bestDifference = selected.length ? target - length : Infinity;
    let ties = 0;
    let finalSentence;
    for (const text of remaining) {
      const difference = Math.abs(length + (selected.length ? 1 : 0) + lengths.get(text) - target);
      if (difference < bestDifference) {
        bestDifference = difference;
        ties = 1;
        finalSentence = text;
      } else if (difference === bestDifference && random(++ties) === 0) {
        finalSentence = text;
      }
    }
    if (finalSentence !== undefined) selected.push(finalSentence);
    return selected;
  }
  root.KoremGenerator = { count, bySentences, byCharacters };
})(globalThis);

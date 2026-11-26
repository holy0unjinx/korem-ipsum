(function (root) {
  'use strict';
  let pending;
  let revision = 0;

  function readSource() {
    // Share simultaneous requests, but read corpus.js again for each generation.
    if (!pending) {
      pending = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `corpus.js?v=${Date.now()}-${++revision}`;
        root.KOREM_CORPUS = undefined;
        script.onload = () => {
          script.remove();
          if (root.KOREM_CORPUS) resolve(root.KOREM_CORPUS);
          else reject(new Error('Missing corpus data'));
        };
        script.onerror = () => {
          script.remove();
          reject(new Error('Corpus could not be loaded'));
        };
        document.head.append(script);
      }).finally(() => { pending = undefined; });
    }
    return pending;
  }

  async function load(lang) {
    if (!['ko', 'en'].includes(lang)) throw new Error('Unknown language');
    const source = await readSource();
    const sentences = source[lang];
    if (!Array.isArray(sentences) || !sentences.length || !sentences.every(text => typeof text === 'string' && text.length)) {
      throw new Error('Invalid corpus');
    }
    return Object.freeze(sentences);
  }
  root.KoremCorpus = { load };
})(globalThis);

(function (root) {
  'use strict';
  const cache = new Map();
  let localSource;

  function readLocalSource() {
    if (!localSource) {
      localSource = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'corpus.js';
        script.onload = () => {
          script.remove();
          if (root.KOREM_CORPUS) resolve(root.KOREM_CORPUS);
          else reject(new Error('Missing corpus data'));
        };
        script.onerror = () => {
          script.remove();
          reject(new Error('Local corpus could not be loaded'));
        };
        document.head.append(script);
      }).catch(error => { localSource = undefined; throw error; });
    }
    return localSource;
  }

  function load(lang) {
    if (!['ko', 'en'].includes(lang)) return Promise.reject(new Error('Unknown language'));
    if (!cache.has(lang)) {
      // file:// cannot fetch local JSON. Classic scripts work without a server.
      const pending = (location.protocol === 'file:'
        ? readLocalSource().then(source => source[lang])
        : fetch(`data/${lang}.json`).then(response => {
            if (!response.ok) throw new Error('Corpus request failed');
            return response.json();
          }))
        .then(sentences => {
          if (!Array.isArray(sentences) || !sentences.length) throw new Error('Invalid corpus');
          return Object.freeze(sentences);
        })
        .catch(error => { cache.delete(lang); throw error; });
      cache.set(lang, pending);
    }
    return cache.get(lang);
  }
  root.KoremCorpus = { load };
})(globalThis);

/**
 * Pranking Devil — Keyword Configuration & Complete-Token Detection
 * Separate from UI components. Browser + Node compatible.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PrankKeywords = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PRANK_KEYWORD_CONFIG = Object.freeze({
    canonical: [
      'sudheer',
      'suder',
      'sudeer',
      'sudir',
      'pari',
      'myren',
      'myran',
      'veshi',
      'poorimon',
      'thayili'
    ],
    variations: [
      'sudher',
      'myre',
      'mairan',
      'veshy',
      'purimon',
      'thayoli',
      'thayli',
      'thayyili'
    ],
    multiWordPhrases: [
      'poori mon',
      'thayi li'
    ]
  });

  function collapseRepeats(value) {
    return value.replace(/(.)\1+/g, '$1');
  }

  var EXACT_SET = new Set();
  var COLLAPSED_SET = new Set();

  PRANK_KEYWORD_CONFIG.canonical.concat(PRANK_KEYWORD_CONFIG.variations).forEach(function (kw) {
    var clean = String(kw).trim().toLowerCase();
    if (!clean) return;
    EXACT_SET.add(clean);
    COLLAPSED_SET.add(collapseRepeats(clean));
  });

  var PHRASE_SET = new Set();
  PRANK_KEYWORD_CONFIG.multiWordPhrases.forEach(function (phrase) {
    var clean = String(phrase).trim().toLowerCase().replace(/\s+/g, ' ');
    if (clean) PHRASE_SET.add(clean);
  });

  /**
   * Normalize raw input (name or @username) into clean lowercase text.
   */
  function normalizeInput(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .trim()
      .replace(/^@+/, '')
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  /**
   * Tokenize input by whitespace and common handle separators (., _, -, @, /).
   * Ensures complete keyword matching rather than arbitrary substring matching
   * (e.g. "Paris" or "Parimal" will NOT match "pari").
   */
  function tokenize(normalized) {
    if (!normalized) return [];
    return normalized
      .split(/[\s._\-@/!?,;:]+/)
      .filter(Boolean);
  }

  /**
   * Check whether a single input string matches any configured prank keyword.
   * Returns { matched: boolean, keyword: string | null }.
   */
  function detectPrankKeyword(rawInput) {
    var normalized = normalizeInput(rawInput);
    if (!normalized) {
      return { matched: false, keyword: null };
    }

    // Check multi-word phrase matches on space-normalized tokens
    var wordsOnly = normalized.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (PHRASE_SET.has(wordsOnly)) {
      return { matched: true, keyword: wordsOnly };
    }
    var phraseList = Array.from(PHRASE_SET);
    for (var p = 0; p < phraseList.length; p++) {
      var phrase = phraseList[p];
      var re = new RegExp('(?:^|\\s)' + phrase.replace(/\s+/g, '\\s+') + '(?:$|\\s)');
      if (re.test(wordsOnly)) {
        return { matched: true, keyword: phrase };
      }
    }

    var tokens = tokenize(normalized);
    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];
      var alphaToken = token.replace(/\d+$/, '');
      var candidates = alphaToken && alphaToken !== token ? [token, alphaToken] : [token];

      for (var c = 0; c < candidates.length; c++) {
        var cand = candidates[c];
        if (!cand) continue;
        if (EXACT_SET.has(cand)) {
          return { matched: true, keyword: cand };
        }
        var collapsed = collapseRepeats(cand);
        if (COLLAPSED_SET.has(collapsed)) {
          return { matched: true, keyword: collapsed };
        }
      }
    }

    return { matched: false, keyword: null };
  }

  /**
   * Check multiple fields (e.g. name and username) with priority.
   */
  function detectPrankInFields() {
    for (var i = 0; i < arguments.length; i++) {
      var res = detectPrankKeyword(arguments[i]);
      if (res.matched) return res;
    }
    return { matched: false, keyword: null };
  }

  return {
    config: PRANK_KEYWORD_CONFIG,
    normalizeInput: normalizeInput,
    tokenize: tokenize,
    detectPrankKeyword: detectPrankKeyword,
    detectPrankInFields: detectPrankInFields
  };
}));

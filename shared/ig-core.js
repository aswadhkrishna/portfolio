/**
 * Shared validation, safe sessionStorage visitor state, and static route helpers.
 * Zero external network calls. Privacy-preserving (sessionStorage only).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.IgCore = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEY = 'ak_ig_visitor';
  var MAX_NAME_LENGTH = 40;
  var MAX_USERNAME_LENGTH = 30;
  var USERNAME_REGEX = /^[a-zA-Z0-9._]+$/;

  function validateName(raw) {
    var trimmed = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
    if (!trimmed) {
      return {
        valid: false,
        value: '',
        error: 'Please enter your name so I know what to call you.'
      };
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      return {
        valid: false,
        value: trimmed,
        error: 'Please keep your name within ' + MAX_NAME_LENGTH + ' characters.'
      };
    }
    return {
      valid: true,
      value: trimmed,
      error: ''
    };
  }

  function validateInstagramUsername(raw) {
    var trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) {
      return {
        valid: false,
        username: '',
        displayHandle: '',
        profileUrl: '',
        verified: false,
        error: 'Please enter your Instagram username, or continue without Instagram below.'
      };
    }

    var cleaned = trimmed.charAt(0) === '@' ? trimmed.slice(1) : trimmed;
    if (!cleaned) {
      return {
        valid: false,
        username: '',
        displayHandle: '',
        profileUrl: '',
        verified: false,
        error: 'Please enter your Instagram username after @.'
      };
    }

    if (cleaned.length > MAX_USERNAME_LENGTH) {
      return {
        valid: false,
        username: cleaned,
        displayHandle: '',
        profileUrl: '',
        verified: false,
        error: 'Instagram usernames cannot exceed ' + MAX_USERNAME_LENGTH + ' characters.'
      };
    }

    if (!USERNAME_REGEX.test(cleaned)) {
      return {
        valid: false,
        username: cleaned,
        displayHandle: '',
        profileUrl: '',
        verified: false,
        error: 'Use only letters, numbers, periods (.), and underscores (_).'
      };
    }

    return {
      valid: true,
      username: cleaned,
      displayHandle: '@' + cleaned,
      profileUrl: 'https://www.instagram.com/' + encodeURIComponent(cleaned) + '/',
      verified: false,
      error: ''
    };
  }

  function buildInstagramUrl(username) {
    var check = validateInstagramUsername(username);
    return check.valid ? check.profileUrl : '';
  }

  function saveVisitor(visitor) {
    if (typeof sessionStorage === 'undefined') return false;
    var nameCheck = validateName(visitor && visitor.name);
    if (!nameCheck.valid) return false;

    var payload = {
      name: nameCheck.value,
      username: '',
      displayHandle: '',
      profileUrl: '',
      hasInstagram: false,
      verified: false,
      source: 'ig',
      savedAt: Date.now()
    };

    if (visitor && visitor.username) {
      var igCheck = validateInstagramUsername(visitor.username);
      if (igCheck.valid) {
        payload.username = igCheck.username;
        payload.displayHandle = igCheck.displayHandle;
        payload.profileUrl = igCheck.profileUrl;
        payload.hasInstagram = true;
      }
    }

    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadVisitor() {
    if (typeof sessionStorage === 'undefined') return null;
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      var nameCheck = validateName(parsed.name);
      if (!nameCheck.valid) return null;

      var result = {
        name: nameCheck.value,
        username: '',
        displayHandle: '',
        profileUrl: '',
        hasInstagram: false,
        verified: false
      };

      if (parsed.username) {
        var igCheck = validateInstagramUsername(parsed.username);
        if (igCheck.valid) {
          result.username = igCheck.username;
          result.displayHandle = igCheck.displayHandle;
          result.profileUrl = igCheck.profileUrl;
          result.hasInstagram = true;
        }
      }

      return result;
    } catch (_) {
      return null;
    }
  }

  function clearVisitor() {
    if (typeof sessionStorage === 'undefined') return;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  /**
   * Resolves the static site root path so routes work both at `/` and at
   * GitHub Pages project subpaths like `/portfolio/`.
   */
  function resolveSiteRoot(pathname) {
    var path = typeof pathname === 'string'
      ? pathname
      : (typeof window !== 'undefined' && window.location ? window.location.pathname : '/');

    path = path.replace(/\/index\.html$/i, '/');
    path = path.replace(/\/(ig|devil)\/?$/i, '/');
    if (!path.endsWith('/')) path += '/';
    return path;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    MAX_NAME_LENGTH: MAX_NAME_LENGTH,
    MAX_USERNAME_LENGTH: MAX_USERNAME_LENGTH,
    USERNAME_REGEX: USERNAME_REGEX,
    validateName: validateName,
    validateInstagramUsername: validateInstagramUsername,
    buildInstagramUrl: buildInstagramUrl,
    saveVisitor: saveVisitor,
    loadVisitor: loadVisitor,
    clearVisitor: clearVisitor,
    resolveSiteRoot: resolveSiteRoot
  };
}));

'use strict';
/* Touches de la télécommande Samsung (et équivalents clavier pour les tests sur PC) */
var Keys = (function () {
  var MAP = {
    37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'enter',
    10009: 'back', 27: 'back', 8: 'back',
    415: 'play', 19: 'pause', 10252: 'playpause', 32: 'playpause', 413: 'stop',
    417: 'ff', 412: 'rw', 427: 'chup', 428: 'chdown', 33: 'chup', 34: 'chdown',
    403: 'red', 404: 'green', 405: 'yellow', 406: 'blue', 457: 'info',
    70: 'yellow', 73: 'info', // F et I au clavier (tests)
    10182: 'exit', 65376: 'done', 65385: 'cancel'
  };
  var TV_KEYS = ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind',
    'ChannelUp', 'ChannelDown', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'Info',
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

  function name(e) {
    var c = e.keyCode;
    if (c >= 48 && c <= 57) return 'd' + (c - 48);
    if (c >= 96 && c <= 105) return 'd' + (c - 96);
    return MAP[c] || null;
  }
  function register() {
    if (!(window.tizen && tizen.tvinputdevice)) return;
    TV_KEYS.forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
  }
  return { name: name, register: register };
})();

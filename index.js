(function () {
  'use strict';

  const VOICE_REGEX = /\[VOICE\]([\s\S]*?)\[\/VOICE\]/g;

  function getKey(raw, key) {
    const m = raw.match(new RegExp(key + '[\\s]*:[\\s]*([\\s\\S]+?)(?=\\n\\s*[a-z0-9_]+\\s*:|\\s*$)', 'i'));
    return m ? m[1].trim() : '';
  }

  function buildWidget(raw) {
    const uid = 'iv_' + Math.random().toString(36).slice(2, 8);
    const name     = getKey(raw, 'char_name') || '—';
    const thoughts = getKey(raw, 'thoughts');
    const desires  = getKey(raw, 'desires');
    const shadows  = getKey(raw, 'shadows');

    function section(id, icon, label, text) {
      const content = text
        ? `<div class="iv-item"><div class="iv-item-bar"></div><div class="iv-item-text" data-reveal="1">${text}</div></div>`
        : `<div class="iv-empty">Нет данных</div>`;
      return `
        <div class="iv-section">
          <div class="iv-sec-head" data-toggle="${uid}_${id}">
            <div class="iv-sec-left">
              <div class="iv-sec-icon">${icon}</div>
              <div class="iv-sec-label">${label}</div>
            </div>
            <div class="iv-chevron" id="${uid}_${id}_ch">›</div>
          </div>
          <div class="iv-sec-body" id="${uid}_${id}_body">
            <div class="iv-sec-inner">${content}</div>
          </div>
        </div>`;
    }

    return `
      <div class="iv-root" data-iv-widget="1">
        <div class="iv-head">
          <div class="iv-head-left">
            <div class="iv-head-dot"></div>
            <div class="iv-head-title">Внутренний голос</div>
          </div>
          <div class="iv-char-name">${name}</div>
        </div>
        ${section('thoughts', '🧠', 'Мысли', thoughts)}
        ${section('desires',  '🩶', 'Желания', desires)}
        ${section('shadows',  '🌫️', 'Страхи & тени', shadows)}
      </div>`;
  }

  function attachListeners(el) {
    el.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key  = btn.getAttribute('data-toggle');
        var body = document.getElementById(key + '_body');
        var ch   = document.getElementById(key + '_ch');
        if (!body || !ch) return;
        var open = body.classList.toggle('open');
        ch.classList.toggle('open', open);
      });
    });
    el.querySelectorAll('[data-reveal]').forEach(function (txt) {
      txt.addEventListener('click', function () {
        txt.classList.toggle('revealed');
      });
    });
  }

  function processMessage(msgEl) {
    if (msgEl.querySelector('[data-iv-widget]')) return;
    var mes = msgEl.querySelector('.mes_text');
    if (!mes) return;
    var html = mes.innerHTML;
    if (!VOICE_REGEX.test(html)) return;
    VOICE_REGEX.lastIndex = 0;
    var newHtml = html.replace(VOICE_REGEX, function (_, raw) {
      return buildWidget(raw);
    });
    if (newHtml !== html) {
      mes.innerHTML = newHtml;
      mes.querySelectorAll('[data-iv-widget]').forEach(attachListeners);
    }
  }

  function processAll() {
    document.querySelectorAll('.mes').forEach(processMessage);
  }

  function startObserver() {
    var chat = document.getElementById('chat');
    if (!chat) { setTimeout(startObserver, 500); return; }
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.classList && node.classList.contains('mes')) {
            processMessage(node);
          } else {
            node.querySelectorAll && node.querySelectorAll('.mes').forEach(processMessage);
          }
        });
        if (m.type === 'characterData' || m.type === 'childList') {
          var mes = m.target.closest && m.target.closest('.mes');
          if (mes) processMessage(mes);
        }
      });
    });
    observer.observe(chat, { childList: true, subtree: true, characterData: true });
  }

  function hookEvents() {
    if (window.eventSource && window.event_types) {
      var et = window.event_types;
      [et.CHARACTER_MESSAGE_RENDERED, et.USER_MESSAGE_RENDERED, et.MESSAGE_UPDATED, et.CHAT_CHANGED]
        .filter(Boolean)
        .forEach(function (ev) {
          eventSource.on(ev, function () { setTimeout(processAll, 50); });
        });
    }
  }

  function init() {
    hookEvents();
    startObserver();
    setTimeout(processAll, 300);
    setTimeout(processAll, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

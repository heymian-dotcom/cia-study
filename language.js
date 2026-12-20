// Text only. Question IDs, answer indices, links, input values and user backups stay untouched.
window.StudyLanguage = (() => {
  'use strict';
  let traditional = /^zh-(HK|MO|TW|Hant)/i.test(navigator.language);
  try {
    const saved = localStorage.getItem('cia_script');
    if (saved) traditional = saved === 'hk';
  } catch {}
  const original = new WeakMap();
  let toHK, toCN;
  const han = /[\u3400-\u9fff]/;
  function fold(value) {
    const raw = value.trim().toLowerCase();
    if (!han.test(raw) || !window.OpenCC) return raw;
    toCN ||= OpenCC.Converter({ from: 'hk', to: 'cn' });
    return toCN(raw);
  }
  const query=value=>StudyTerms.common(fold(value));
  const labels = ['placeholder','title','aria-label','alt'];
  // Text and each Attr are separate keys. Never change option values, input
  // contents, URLs or saved choices. Restore the exact original on switch.
  function convert(node) {
    if (!node || !han.test(node.nodeValue)) return;
    const old = original.get(node);
    if (old && node.nodeValue === old.hk) {
      if (!traditional) { node.nodeValue = old.cn; original.delete(node); }
      return;
    }
    if (!traditional || !window.OpenCC) return;
    toHK ||= OpenCC.Converter({from: 'cn', to: 'hk'});
    const hk = toHK(node.nodeValue);
    if (node.nodeValue !== hk) {
      original.set(node, { cn: node.nodeValue, hk });
      node.nodeValue = hk;
    }
  }
  function translate(node) {
    if (node.nodeType === 3) {
      if (!node.parentElement?.matches('script,style,textarea,[data-script]')) convert(node);
    } else if (node.nodeType === 1 && !node.matches('script,style,[data-script]')) {
      for (const key of labels) convert(node.getAttributeNode(key));
      if (node.tagName !== 'TEXTAREA') node.childNodes.forEach(translate);
    }
  }
  function apply() {
    document.documentElement.lang = traditional ? 'zh-HK' : 'zh-CN';
    translate(document.body);
    translate(document.querySelector('title'));
  }
  function init() {
    apply();
    new MutationObserver(changes => {
      if (!traditional) return;
      for (const change of changes) {
        if (change.type === 'characterData') translate(change.target);
        else if (change.type === 'attributes') convert(change.target.getAttributeNode(change.attributeName));
        else change.addedNodes.forEach(translate);
      }
    }).observe(document.body, { childList:true, subtree:true, characterData:true, attributeFilter:labels });
  }
  function dialog(C) {
    const root = C.openModal(`
      <h3>阅读与答题语言</h3>
      <p class="muted">切换语言不会改变答案和计时。</p>
      <div class="row" style="justify-content:start">
        ${[['zh','中文'], ['bilingual','中英对照'], ['en','English']].map(([k,v]) =>
          `<button class="btn ${k === C.state.settings.lang ? 'primary' : ''}" data-language="${k}">${v}</button>`).join('')}
      </div>
      <p class="muted">中文显示（本机）</p>
      <div class="row" style="justify-content:start">
        <button data-script="hk" class="btn ${traditional ? 'primary' : ''}">繁體中文</button>
        <button data-script="cn" class="btn ${!traditional ? 'primary' : ''}">简体中文</button>
      </div>
      <p class="faint">中英文题干与选项，中文解析。繁体由 OpenCC 转换，用词可对照官方考纲。</p>
      <div class="row"><button class="btn" id="lang-close">完成</button></div>`);
    root.querySelectorAll('[data-language]').forEach(b => b.onclick = () => {
      C.state.settings.lang = b.dataset.language;
      C.touchSettings(); C.saveState(); C.applyLangButtons();
      C.rerender({preserveScroll:true}); dialog(C);
    });
    root.querySelectorAll('[data-script]').forEach(b => b.onclick = () => {
      traditional = b.dataset.script === 'hk';
      try { localStorage.setItem('cia_script', b.dataset.script); } catch {}
      apply();
      dialog(C);
    });
    root.querySelector('#lang-close').onclick = C.closeModal;
  }
  return {query, fold, dialog, init};
})();

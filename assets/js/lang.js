// Переключатель языка. Русский текст стоит в разметке, английский рядом:
// data-en для содержимого элемента, data-en-alt, data-en-aria-label и data-en-content для атрибутов.
const root = document.documentElement;
const ATTRS = ['alt', 'aria-label', 'content'];
const stored = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
const remember = (lang) => { try { localStorage.setItem('lang', lang); } catch { /* хранилище закрыто */ } };

const texts = [...document.querySelectorAll('[data-en]')].map((el) => ({ el, ru: el.innerHTML }));
const attrs = ATTRS.flatMap((name) => [...document.querySelectorAll(`[data-en-${name}]`)]
  .map((el) => ({ el, name, ru: el.getAttribute(name), en: el.getAttribute(`data-en-${name}`) })));
const buttons = document.querySelectorAll('.lang button');

let current = 'ru';
function show(lang) {
  if (lang !== current) {
    current = lang;
    texts.forEach(({ el, ru }) => { el.innerHTML = lang === 'en' ? el.dataset.en : ru; });
    attrs.forEach(({ el, name, ru, en }) => el.setAttribute(name, lang === 'en' ? en : ru));
    root.lang = lang;
    document.dispatchEvent(new Event('langchange'));
  }
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
}

// В адресе ?lang=en: такой ссылкой можно поделиться, и сайт сразу откроется на английском
function mark(lang) {
  const url = new URL(location.href);
  if (lang === 'en') url.searchParams.set('lang', 'en'); else url.searchParams.delete('lang');
  history.replaceState(history.state, '', url);
}

// Адрес главнее только при обычном переходе по ссылке. При «Назад» и перезагрузке
// важнее последний выбор: в старом адресе мог остаться прежний язык
const followed = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
let asked = new URLSearchParams(location.search).get('lang');
if (!followed && stored()) asked = null;
if (asked === 'en' || asked === 'ru') remember(asked);
show((asked || stored()) === 'en' ? 'en' : 'ru');
mark(current);
root.classList.remove('lang-wait');

buttons.forEach((b) => b.addEventListener('click', () => {
  remember(b.dataset.lang);
  show(b.dataset.lang);
  mark(b.dataset.lang);
}));
document.querySelector('.lang')?.removeAttribute('hidden');

// Возврат кнопкой «Назад»: страница из памяти браузера берёт выбранный язык
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  const lang = stored() === 'en' ? 'en' : 'ru';
  show(lang);
  mark(lang);
});

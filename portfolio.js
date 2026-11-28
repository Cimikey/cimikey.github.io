const dialog = document.querySelector('#portfolio-dialog');
const scrollArea = dialog?.querySelector('.dialog-scroll');
const homeTitle = document.title;
const templates = new Map(
  Array.from(document.querySelectorAll('template[id^="view-"]'), item => [item.id.slice(5), item])
);
const views = new Map();
const focusAtDepth = new Map();
const scrollAtDepth = new Map();
let shown = [];
let homeFocus = null;
let homeScroll = 0;
let movingBack = false;

function getView(key) {
  if (!views.has(key)) {
    views.set(key, templates.get(key).content.firstElementChild.cloneNode(true));
  }
  return views.get(key);
}

function state() {
  return history.state?.portfolio ?? [];
}

function display(next, opener) {
  const previousDepth = shown.length;
  const active = opener ?? document.activeElement;
  if (previousDepth) {
    scrollArea.querySelector('video')?.pause();
    scrollAtDepth.set(shown.join('/'), scrollArea.scrollTop);
    focusAtDepth.set(shown.join('/'), active);
  } else if (next.length) {
    homeFocus = active;
    homeScroll = window.scrollY;
  }

  if (!next.length) {
    document.body.classList.remove('panel-open');
    if (dialog.open) dialog.close();
    scrollArea.replaceChildren();
    document.title = homeTitle;
    if (previousDepth) {
      window.scrollTo(0, homeScroll);
      homeFocus?.focus({ preventScroll: true });
    }
    shown = next;
    return;
  }

  const key = next.at(-1);
  scrollArea.replaceChildren(getView(key));
  document.body.classList.add('panel-open');
  if (!dialog.open) dialog.showModal();
  const panel = scrollArea.firstElementChild;
  document.title = `${panel.dataset.title} | ${homeTitle}`;
  const stackKey = next.join('/');
  scrollArea.scrollTop = scrollAtDepth.get(stackKey) ?? 0;
  const previousFocus = focusAtDepth.get(stackKey);
  if (next.length < previousDepth && panel.contains(previousFocus)) {
    previousFocus.focus({ preventScroll: true });
  } else {
    panel.querySelector('h1').focus({ preventScroll: true });
  }
  shown = next;
}

function closeLevel() {
  if (movingBack || !state().length) return;
  movingBack = true;
  history.back();
}

document.addEventListener('toggle', event => {
  const disclosure = event.target;
  if (disclosure.matches('details.video-disclosure:not([open])')) {
    disclosure.querySelector('video')?.pause();
  }
}, true);

document.addEventListener('click', event => {
  if (!dialog || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return;
  const link = event.target.closest('a');
  if (!link) return;
  if (link.hasAttribute('data-close') && dialog.contains(link)) {
    event.preventDefault();
    closeLevel();
    return;
  }
  const key = link.dataset.open;
  if (!templates.has(key)) return;
  event.preventDefault();
  const next = [...state(), key];
  history.pushState({ portfolio: next }, '', link.href);
  display(next, link);
});

dialog?.addEventListener('cancel', event => {
  event.preventDefault();
  closeLevel();
});
dialog?.addEventListener('click', event => {
  if (event.target === dialog) closeLevel();
});
window.addEventListener('popstate', () => {
  if (!dialog) return;
  movingBack = false;
  display(state());
});

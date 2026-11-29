// The site's shelf: live clock, launcher bubble with section search and the
// same calculator HypeDE's launcher uses, copy buttons, current-section pill.
import {evaluate, looksLikeMath} from './calculator.js';

const lang = document.documentElement.lang.startsWith('ru') ? 'ru' : 'en';

// Clock and date in the tray
const clock = document.querySelector('.tray .time');
const date = document.querySelector('.tray .date');
function tick() {
    const now = new Date();
    if (clock) clock.textContent = now.toLocaleTimeString(lang, {hour: '2-digit', minute: '2-digit'});
    if (date) date.textContent = now.toLocaleDateString(lang, {day: 'numeric', month: 'short'}).replace('.', '');
}
tick();
setInterval(tick, 15000);

// Launcher bubble
const ring = document.querySelector('.ring');
const bubble = document.getElementById('launcher');
const input = document.getElementById('launcher-search');
const list = bubble?.querySelector('ul');
const calc = bubble?.querySelector('.calc');
const targets = [...document.querySelectorAll('[data-launcher]')].map(el => ({
    title: el.dataset.launcher,
    href: `#${el.id}`,
}));

function render() {
    const q = input.value.trim().toLocaleLowerCase();
    list.replaceChildren(...targets
        .filter(t => !q || t.title.toLocaleLowerCase().includes(q))
        .map(t => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = t.href;
            a.textContent = t.title;
            a.addEventListener('click', () => toggle(false));
            li.append(a);
            return li;
        }));
    const value = looksLikeMath(input.value) ? evaluate(input.value) : null;
    calc.hidden = value === null;
    if (value !== null) calc.textContent = `= ${value}`;
}

function toggle(open = bubble.hidden) {
    bubble.hidden = !open;
    ring.setAttribute('aria-expanded', String(open));
    if (open) {
        render();
        input.focus();
    }
}

if (ring && bubble) {
    ring.addEventListener('click', () => toggle());
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            const first = list.querySelector('a');
            if (first) {
                location.hash = first.getAttribute('href');
                toggle(false);
            }
        }
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !bubble.hidden) {
            toggle(false);
            ring.focus();
        }
    });
    document.addEventListener('click', e => {
        if (!bubble.hidden && !bubble.contains(e.target) && !ring.contains(e.target)) toggle(false);
    });
}

// «Скачать Alpha»: сначала предупреждение
// Без JS кнопка просто ведёт в репозиторий альфы, где то же предупреждение.
const alphaDialog = document.getElementById('alpha-dialog');
if (alphaDialog?.showModal) {
    const ack = document.getElementById('alpha-ack');
    const links = alphaDialog.querySelectorAll('[data-alpha-link]');
    const sync = () => {
        for (const link of links) {
            link.setAttribute('aria-disabled', String(!ack.checked));
            link.tabIndex = ack.checked ? 0 : -1;
        }
    };
    ack.addEventListener('change', sync);
    for (const button of document.querySelectorAll('[data-alpha]')) {
        button.addEventListener('click', e => {
            e.preventDefault();
            ack.checked = false;
            sync();
            alphaDialog.showModal();
        });
    }
}

// Copy buttons
for (const button of document.querySelectorAll('[data-copy]')) {
    const label = button.textContent;
    button.addEventListener('click', async () => {
        const text = document.getElementById(button.dataset.copy).textContent.trim();
        try {
            await navigator.clipboard.writeText(text);
            button.textContent = button.dataset.done;
        } catch {
            const range = document.createRange();
            range.selectNodeContents(document.getElementById(button.dataset.copy));
            getSelection().removeAllRanges();
            getSelection().addRange(range);
            button.textContent = button.dataset.select;
        }
        setTimeout(() => (button.textContent = label), 1800);
    });
}

// Scroll reveal
// Only for what is below the fold at load: the first screen is already
// animated by CSS and must never start out invisible.
const motionOk = !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motionOk && 'IntersectionObserver' in window) {
    const candidates = document.querySelectorAll(
        '.section-head, .part-text, .part .screen, .how article, .step, .gallery:not(.rail) .screen, .wave-band, pre.tree, .spec dl > div, .cta');
    const revealer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('in');
            revealer.unobserve(entry.target);
        }
    }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
    for (const el of candidates) {
        if (el.getBoundingClientRect().top < innerHeight) continue;
        el.classList.add('reveal');
        revealer.observe(el);
    }
    document.documentElement.classList.add('motion');
}

// Лента скриншотов: кнопки «назад» и «вперёд»
for (const rail of document.querySelectorAll('.gallery.rail')) {
    const nav = document.createElement('div');
    nav.className = 'rail-nav';
    for (const [dir, label, en, ru] of [[-1, '←', 'Previous', 'Назад'], [1, '→', 'Next', 'Вперёд']]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-label', lang === 'ru' ? ru : en);
        b.addEventListener('click', () => rail.scrollBy({left: dir * rail.clientWidth * 0.8, behavior: motionOk ? 'smooth' : 'auto'}));
        nav.append(b);
    }
    rail.after(nav);
}

// Полоска на полке: сколько страницы прочитано
const shelf = document.querySelector('.shelf');
let queued = false;
addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
        queued = false;
        const max = document.documentElement.scrollHeight - innerHeight;
        shelf?.style.setProperty('--read', max > 0 ? (scrollY / max).toFixed(4) : '0');
    });
}, {passive: true});

// Current section on the shelf
const links = new Map([...document.querySelectorAll('.shelf-apps a[href^="#"]')]
    .map(a => [a.getAttribute('href').slice(1), a]));
if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            for (const a of links.values()) a.removeAttribute('aria-current');
            links.get(entry.target.id)?.setAttribute('aria-current', 'true');
        }
    }, {rootMargin: '-40% 0px -55% 0px'});
    for (const id of links.keys()) {
        const section = document.getElementById(id);
        if (section) observer.observe(section);
    }
}

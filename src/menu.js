const toggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('menu');

function setMenuOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

toggle.hidden = false;
toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', () => setMenuOpen(false));

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        toggle.focus();
    }
});

document.addEventListener('focusin', event => {
    if (event.target !== toggle && !menu.contains(event.target)) setMenuOpen(false);
});

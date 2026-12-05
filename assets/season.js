// С 1 декабря по 10 января логотип и значок вкладки — новогодние.
const now = new Date();
if (now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 10)) {
  for (const el of document.querySelectorAll('img[src*="img/logo.svg"], link[rel="icon"][href*="img/logo.svg"]')) {
    const attr = el.tagName === 'IMG' ? 'src' : 'href';
    el.setAttribute(attr, el.getAttribute(attr).replace('logo.svg', 'logo-newyear.svg'));
  }
}

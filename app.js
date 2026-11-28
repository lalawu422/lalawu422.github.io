const nav = [
  ['index.html', 'Overview'], ['research.html', 'Research'], ['methods.html', 'Methods'],
  ['results.html', 'Results'], ['atlas.html', 'Spatial atlas'], ['about.html', 'About']
];
const currentPage = location.pathname.split('/').pop() || 'index.html';
const header = document.querySelector('#site-header');
if (header) {
  const menuLinks = nav.map(([href, title]) => `<a href="${href}"${href === currentPage ? ' aria-current="page"' : ''}>${title}</a>`).join('');
  header.innerHTML = `<a class="skip" href="#main-content">Skip to content</a><div class="nav-inner"><a class="signature" href="index.html"><img alt="" width="35" height="35" src="assets/mark.svg"><span>Yulin Wu</span></a><button type="button" class="menu-toggle" aria-controls="primary-nav" aria-expanded="false">Menu <span aria-hidden="true">☰</span></button><nav id="primary-nav" aria-label="Main navigation">${menuLinks}</nav><a class="contact-link" href="mailto:yulinwu2248@gmail.com">Get in touch <span aria-hidden="true">↗</span></a></div>`;
  const toggle = header.querySelector('.menu-toggle');
  const close = () => { toggle.setAttribute('aria-expanded', 'false'); header.classList.remove('menu-open'); };
  toggle.addEventListener('click', () => {const open = !header.classList.contains('menu-open'); header.classList.toggle('menu-open', open); toggle.setAttribute('aria-expanded', String(open));});
  header.addEventListener('keydown', event => {if(event.key === 'Escape' && header.classList.contains('menu-open')) {close();toggle.focus();}});
  document.addEventListener('pointerdown', event => {if (!header.contains(event.target)) close();});
}
const main = document.querySelector('main');
if (main && !document.getElementById('main-content')) {
  if (main.id) document.querySelector('.skip')?.setAttribute('href', '#' + main.id);
  else main.id = 'main-content';
}
const footer = document.querySelector('#site-footer');
if (footer) footer.innerHTML = `<div class="footer-in"><div><a class="foot-name" href="index.html">Yulin Wu</a><p>Geospatial research · Dublin, Ireland</p></div><div class="foot-links"><a href="sources.html">Data &amp; credits</a><a href="mailto:yulinwu2248@gmail.com">Email <span aria-hidden="true">↗</span></a><a href="#site-header">Back to top ↑</a></div></div>`;

const homeCut = document.getElementById('home-cut');
if (homeCut) {
  const redraw = () => {
    for (const panel of document.querySelectorAll('#home-threshold [data-cut]'))
      panel.hidden = panel.dataset.cut !== homeCut.value;
  };
  homeCut.addEventListener('change', redraw);
  redraw();
}

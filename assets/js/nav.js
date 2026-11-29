(function () {
  const header = document.querySelector('.site-header');
  const button = header.querySelector('.menu-toggle');
  const nav = header.querySelector('.main-nav');
  const ministries = nav.querySelector('.nav-group');
  const summary = ministries.querySelector('summary');
  const mobile = window.matchMedia('(max-width: 900px)');

  function closeMenu() {
    button.setAttribute('aria-expanded', 'false');
    ministries.open = false;
  }

  button.addEventListener('click', function () {
    if (button.getAttribute('aria-expanded') === 'true') closeMenu();
    else button.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', function (event) {
    if (!header.contains(event.target) || event.target.closest('a')) closeMenu();
    else if (!ministries.contains(event.target)) ministries.open = false;
  });
  document.addEventListener('focusin', function (event) {
    if (!header.contains(event.target)) closeMenu();
    else if (!ministries.contains(event.target)) ministries.open = false;
  });
  header.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (ministries.open) {
      ministries.open = false;
      summary.focus();
    } else if (button.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      button.focus();
    }
  });
  mobile.addEventListener('change', closeMenu);
  header.setAttribute('data-menu-ready', '');
})();

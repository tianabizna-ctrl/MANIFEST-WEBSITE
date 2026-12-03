(function () {
  const photoLink = 'a[data-lb]';
  if (!document.querySelector(photoLink) || typeof HTMLDialogElement === 'undefined') return;

  const viewer = document.createElement('dialog');
  viewer.className = 'lightbox';
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML =
    '<div class="viewer-bar"><span class="viewer-title">Community photos</span><button type="button" class="viewer-close" autofocus>Close</button></div>' +
    '<img alt="">' +
    '<div class="viewer-bar"><p role="status"></p><div class="viewer-controls">' +
    '<button type="button" class="viewer-prev">Previous</button><button type="button" class="viewer-next">Next</button></div></div>';
  document.body.appendChild(viewer);
  const image = viewer.querySelector('img');
  const status = viewer.querySelector('[role="status"]');
  const controls = viewer.querySelector('.viewer-controls');
  let photos = [];
  let index = 0;
  let trigger;

  function showPhoto(position) {
    index = (position + photos.length) % photos.length;
    const link = photos[index];
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    status.textContent = 'Photo ' + (index + 1) + ' of ' + photos.length;
  }

  document.addEventListener('click', function (event) {
    const link = event.target.closest(photoLink);
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    trigger = link;
    const series = link.closest('.photo-series');
    viewer.querySelector('.viewer-title').textContent = series ? series.querySelector('h2, h3').textContent : 'Community photos';
    const group = link.closest('.grid');
    photos = group ? Array.from(group.querySelectorAll(photoLink)) : [link];
    controls.hidden = photos.length < 2;
    showPhoto(photos.indexOf(link));
    viewer.showModal();
  });
  viewer.querySelector('.viewer-prev').addEventListener('click', () => showPhoto(index - 1));
  viewer.querySelector('.viewer-next').addEventListener('click', () => showPhoto(index + 1));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('click', function (event) {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => trigger.focus({ preventScroll: true }));
})();

/* Preserve links into ministry albums, including a repeated visit to a closed album. */
(function () {
  function revealAlbum() {
    const target = document.getElementById(location.hash.slice(1));
    const album = target && target.closest('details.loc');
    if (!album) return;
    album.open = true;
    target.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', revealAlbum);
  document.addEventListener('click', function (event) {
    const link = event.target.closest('a[href]');
    if (link && link.hash && link.href === location.href) revealAlbum();
  });
  revealAlbum();
})();

(function () {
  const controls = document.querySelector('.album-tools');
  const search = controls.querySelector('input');
  const buttons = controls.querySelectorAll('button');
  const result = controls.querySelector('.album-result');
  const empty = document.querySelector('.album-empty');
  const albums = Array.from(document.querySelectorAll('.album-shelf > li'), function (card) {
    const detail = document.getElementById(card.querySelector('a').hash.slice(1));
    return { card, text: (card.querySelector('.cover-copy').textContent + ' ' + detail.querySelector('.album-intro').textContent).toLowerCase() };
  });
  let topic = 'all';

  function updateAlbums() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    albums.forEach(function ({ card, text }) {
      const matchesTopic = topic === 'all' || card.dataset.topic === topic;
      card.hidden = !matchesTopic || !terms.every(term => text.includes(term));
      if (!card.hidden) count++;
    });
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    });
    result.textContent = count + (count === 1 ? ' album' : ' albums');
    empty.hidden = count > 0;
  }

  search.addEventListener('input', updateAlbums);
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      topic = button.dataset.topic;
      updateAlbums();
    });
  });
  empty.querySelector('button').addEventListener('click', function () {
    search.value = '';
    topic = 'all';
    search.focus();
    updateAlbums();
  });
  window.addEventListener('pageshow', updateAlbums);
  updateAlbums();
  controls.hidden = false;
})();

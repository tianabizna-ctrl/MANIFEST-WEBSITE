(function () {
  const filters = document.querySelector('.album-filters');
  const albums = document.querySelectorAll('.album-shelf > li');
  const buttons = filters.querySelectorAll('button');
  const result = filters.querySelector('.album-result');

  function selectTopic(topic) {
    let count = 0;
    albums.forEach(function (album) {
      album.hidden = topic !== 'all' && album.dataset.topic !== topic;
      if (!album.hidden) count++;
    });
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    });
    result.textContent = count + (count === 1 ? ' album' : ' albums');
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', () => selectTopic(button.dataset.topic));
  });
  filters.hidden = false;
})();

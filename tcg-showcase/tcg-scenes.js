document.addEventListener('click', event => {
  const button = event.target.closest('button[data-pokemon-scene], button[data-magic-scene]');
  if (!button) return;
  const pokemon = button.dataset.pokemonScene;
  const magic = button.dataset.magicScene;
  if (pokemon) {
    const image = document.getElementById('scene-character');
    if (!image) return;
    image.classList.add('changing');
    const next = new Image();
    next.onload = () => {
      image.src = next.src;
      requestAnimationFrame(() => image.classList.remove('changing'));
    };
    next.onerror = () => image.classList.remove('changing');
    next.src = 'tcg-art/' + pokemon;
  }
  if (magic) {
    const scene = document.getElementById('magic-scene');
    if (scene) scene.style.setProperty('--art', 'url(tcg-art/' + magic + ')');
  }
  button.parentElement.querySelectorAll('button').forEach(item => {
    item.setAttribute('aria-pressed', String(item === button));
  });
});

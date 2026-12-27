const grid = document.getElementById('character-grid');
const dialog = document.getElementById('story-dialog');
let current = 0;
let trigger = null;

function showStory(index) {
  current = (index + characters.length) % characters.length;
  const item = characters[current];
  const image = document.getElementById('story-image');
  image.src = 'media/' + item.image;
  image.alt = item.name;
  document.getElementById('story-name').textContent = item.name;
  const text = document.getElementById('story-text');
  text.replaceChildren();
  item.description.split('\n\n').forEach(part => {
    const p = document.createElement('p');
    p.textContent = part;
    text.append(p);
  });
  document.getElementById('story-count').textContent = (current + 1) + ' / ' + characters.length;
  dialog.scrollTop = 0;
}

characters.forEach((item, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'character-card';
  button.setAttribute('aria-label', 'Read ' + item.name + '’s story');
  const image = document.createElement('img');
  image.src = 'media/' + item.image;
  image.alt = '';
  image.loading = 'lazy';
  const label = document.createElement('div');
  label.className = 'card-label';
  const name = document.createElement('strong');
  name.textContent = item.name;
  const arrow = document.createElement('span');
  arrow.textContent = '↗';
  arrow.setAttribute('aria-hidden', 'true');
  label.append(name, arrow);
  button.append(image, label);
  button.addEventListener('click', () => {
    trigger = button;
    showStory(index);
    dialog.showModal();
  });
  grid.append(button);
});
document.querySelector('.close').addEventListener('click', () => dialog.close());
document.getElementById('story-prev').addEventListener('click', () => showStory(current - 1));
document.getElementById('story-next').addEventListener('click', () => showStory(current + 1));
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); showStory(current - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); showStory(current + 1); }
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  }
});
dialog.addEventListener('close', () => { if (trigger) trigger.focus(); });

const socialLinks = [
  ['Twitch','https://twitch.tv/tzickyt','twitch'],
  ['Discord','https://discord.com/invite/uX2xPH9','discord'],
  ['Twitter','https://twitter.com/TzickyT','twitter'],
  ['Instagram','https://instagram.com/tzickyt.vu/','instagram'],
  ['Instagram','https://instagram.com/tzickyt/','instagram2'],
  ['DeviantArt','https://deviantart.com/tzickyt','deviantart'],
  ['TikTok','https://tiktok.com/@tzickyt','tiktok'],
  ['YouTube','https://youtube.com/TzickyT','youtube']
];
document.querySelectorAll('[data-social]').forEach(container => {
  socialLinks.forEach(([name, url, file]) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('aria-label', name);
    const image = document.createElement('img');
    image.src = 'media/' + file + '.avif';
    image.alt = name;
    link.append(image);
    container.append(link);
  });
});

const navLinks = Array.from(document.querySelectorAll('nav a[href^="#"]'));
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
    }
  });
}, { rootMargin: '-20% 0px -55% 0px' });
sections.forEach(section => observer.observe(section));
document.querySelectorAll('.character-card').forEach((card, index) => {
  const number = document.createElement('span');
  number.className = 'card-number';
  number.setAttribute('aria-hidden', 'true');
  number.textContent = String(index + 1).padStart(2, '0');
  card.append(number);
});

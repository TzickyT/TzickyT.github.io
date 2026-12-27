const pageSize = 8;
const totalPages = Math.ceil(characters.length / pageSize);
let page = 0;
let selected = 0;
const cards = document.getElementById('cards');
const media = name => 'media/' + name;

function showCharacter(index) {
  selected = index;
  const item = characters[index];
  document.getElementById('character-art').src = media(item.art);
  document.getElementById('character-art').alt = item.name;
  document.getElementById('class-icon').src = media(item.icon);
  document.getElementById('character-name').textContent = item.name;
  document.getElementById('character-class').textContent = item.className;
  cards.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', Number(button.dataset.index) === index ? 'true' : 'false');
  });
}

function renderPage() {
  cards.replaceChildren();
  const start = page * pageSize;
  const items = characters.slice(start, start + pageSize);
  items.forEach((item, offset) => {
    const index = start + offset;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.index = index;
    button.setAttribute('aria-label', 'View ' + item.name);
    const image = document.createElement('img');
    image.src = media(item.art);
    image.alt = '';
    const label = document.createElement('span');
    label.textContent = item.name;
    button.append(image, label);
    button.addEventListener('click', () => showCharacter(index));
    cards.append(button);
  });
  document.getElementById('page-number').textContent = 'Page ' + (page + 1) + ' of ' + totalPages;
  showCharacter(start);
}

document.getElementById('previous').addEventListener('click', () => {
  page = (page - 1 + totalPages) % totalPages;
  renderPage();
});
document.getElementById('next').addEventListener('click', () => {
  page = (page + 1) % totalPages;
  renderPage();
});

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
document.querySelectorAll('[data-social],#social').forEach(container => {
  socialLinks.forEach(([name, url, file]) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('aria-label', name);
    const image = document.createElement('img');
    image.src = media(file + '.avif');
    image.alt = name;
    link.append(image);
    container.append(link);
  });
});
renderPage();

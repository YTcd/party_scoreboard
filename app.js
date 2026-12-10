const KEY = 'party-scoreboard';
const MEDALS = ['🥇', '🥈', '🥉'];

const board = document.getElementById('board');
const empty = document.getElementById('empty');
const form = document.getElementById('add-form');
const nameInput = document.getElementById('name-input');
const stepInput = document.getElementById('step-input');

let players = [];

// localStorage에서 참가자/점수 단위를 복원한다. 값이 깨졌으면 빈 상태로 시작한다.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.players)) {
      players = saved.players;
      stepInput.value = saved.step || 1;
    }
  } catch {
    players = [];
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify({ players, step: Number(stepInput.value) }));
}

function changeScore(id, delta) {
  const player = players.find(p => p.id === id);
  if (player) player.score += delta;
  save();
  render();
}

function removePlayer(id) {
  players = players.filter(p => p.id !== id);
  save();
  render();
}

// 점수 내림차순으로 한 줄씩 그린다. 동점이면 추가한 순서를 유지한다.
function render() {
  const step = Math.max(1, Number(stepInput.value) || 1);
  const ranked = players.map((p, i) => ({ ...p, order: i }))
    .sort((a, b) => b.score - a.score || a.order - b.order);

  board.replaceChildren();
  empty.classList.toggle('hidden', players.length > 0);

  ranked.forEach((player, index) => {
    const row = document.createElement('li');
    row.className = index === 0 ? 'row top' : 'row';

    const rank = document.createElement('span');
    rank.className = 'rank';
    rank.textContent = MEDALS[index] || index + 1;

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = player.name;

    const score = document.createElement('span');
    score.className = 'score';
    score.textContent = player.score;

    const minus = document.createElement('button');
    minus.className = 'minus';
    minus.textContent = '−' + step;
    minus.onclick = () => changeScore(player.id, -step);

    const plus = document.createElement('button');
    plus.className = 'plus';
    plus.textContent = '+' + step;
    plus.onclick = () => changeScore(player.id, step);

    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '✕';
    del.title = '삭제';
    del.onclick = () => removePlayer(player.id);

    row.append(rank, name, score, minus, plus, del);
    board.append(row);
  });
}

form.onsubmit = (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;
  players.push({ id: Date.now().toString(36), name, score: 0 });
  nameInput.value = '';
  save();
  render();
};

stepInput.oninput = () => { save(); render(); };

document.getElementById('reset-scores').onclick = () => {
  if (!players.length || !confirm('모든 점수를 0으로 되돌릴까요?')) return;
  players.forEach(p => { p.score = 0; });
  save();
  render();
};

document.getElementById('clear-all').onclick = () => {
  if (!players.length || !confirm('참가자를 모두 삭제할까요?')) return;
  players = [];
  save();
  render();
};

load();
render();

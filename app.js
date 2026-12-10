const KEY = "party-scoreboard";
const TEAM_IDS = ["A", "B", "C"];
const HALVES = ["first", "second"];
const HALF_LABEL = { first: "전반전", second: "후반전" };
const MEDALS = ["🥇", "🥈", "🥉"];

const teamsEl = document.getElementById("teams");
const halvesEl = document.getElementById("halves");
const badgeEl = document.getElementById("unassigned-badge");
const stepInput = document.getElementById("step-input");
const rosterDialog = document.getElementById("roster-dialog");
const rosterList = document.getElementById("roster-list");
const rosterHalf = document.getElementById("roster-half");
const rankingDialog = document.getElementById("ranking-dialog");
const rankingBodies = document.querySelectorAll(".ranking tbody");
const rankingEmpty = document.getElementById("ranking-empty");

// 전반/후반 팀 배정표. 여기만 고치면 명단과 배정이 바뀐다.
// 같은 이름이 양쪽에 있으면 같은 사람으로 보고 개인 점수를 합산한다.
const DEFAULT_ROSTER = {
  first: {
    A: ["김지하", "김태우", "문경찬", "오재원", "이서린"],
    B: ["김주희", "문성민", "오기선", "이하은"],
    C: ["고승영", "김동현", "김연재", "정영현"],
  },
  // 후반은 같은 13명을 팀만 섞는다.
  // 여자가 전반에 같은 팀이던 남자를 다시 만나지 않도록 짠 배치(남녀 재회 0쌍).
  second: {
    A: ["김연재", "문경찬", "문성민", "오재원", "정영현"],
    B: ["고승영", "김주희", "김태우", "이하은"],
    C: ["김동현", "김지하", "오기선", "이서린"],
  },
};

let state = blankState();

function blankState() {
  return {
    half: "first",
    step: 1,
    teams: {
      A: { name: "1팀", score: { first: 0, second: 0 } },
      B: { name: "2팀", score: { first: 0, second: 0 } },
      C: { name: "3팀", score: { first: 0, second: 0 } },
    },
    members: defaultMembers(),
  };
}

// 배정표 두 개를 합쳐 멤버 배열을 만든다. 한쪽에만 있는 사람은 다른 쪽이 미배정이 된다.
function defaultMembers() {
  const byName = new Map();

  HALVES.forEach((half) => {
    TEAM_IDS.forEach((teamId) => {
      (DEFAULT_ROSTER[half][teamId] || []).forEach((name) => {
        if (!byName.has(name)) {
          byName.set(name, {
            id: name,
            name,
            team: { first: null, second: null },
            personal: { first: 0, second: 0 },
          });
        }
        byName.get(name).team[half] = teamId;
      });
    });
  });

  return [...byName.values()];
}

// localStorage에서 상태를 복원한다. 값이 없거나 깨졌으면 빈 상태로 시작한다.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.teams && Array.isArray(saved.members)) state = saved;
  } catch {
    state = blankState();
  }
  applyDefaultRoster();
  stepInput.value = state.step;
}

// 명단과 팀 배정은 항상 DEFAULT_ROSTER가 기준이다.
// 저장된 값에서는 점수만 이어받고, 진행 중 직접 추가한 사람은 그대로 둔다.
function applyDefaultRoster() {
  const saved = new Map(state.members.map((m) => [m.name, m]));

  state.members = defaultMembers().map((member) => {
    const prev = saved.get(member.name);
    if (prev) {
      member.personal = prev.personal;
      saved.delete(member.name);
    }
    return member;
  });

  saved.forEach((extra) => state.members.push(extra));
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function step() {
  return Math.max(1, Number(stepInput.value) || 1);
}

function membersOf(teamId, half = state.half) {
  return state.members
    .filter((m) => m.team[half] === teamId)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

// 팀 점수를 올리고, 그 시점에 해당 팀 소속인 팀원 전원의 개인 점수에도 같은 값을 더한다.
function changeScore(teamId, delta) {
  state.teams[teamId].score[state.half] += delta;
  membersOf(teamId).forEach((m) => {
    m.personal[state.half] += delta;
  });
  save();
  render();
}

function setHalf(half) {
  state.half = half;
  save();
  render();
}

function total(member) {
  return member.personal.first + member.personal.second;
}

function render() {
  halvesEl.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("on", b.dataset.half === state.half);
  });
  renderTeams();
  renderRoster();
  renderRanking();

  const unassigned = state.members.filter((m) => !m.team[state.half]).length;
  badgeEl.textContent = unassigned;
  badgeEl.classList.toggle("on", unassigned > 0);
}

// 3개 팀 카드를 고정 위치로 그린다(순위에 따라 자리가 바뀌지 않도록).
function renderTeams() {
  teamsEl.replaceChildren();

  TEAM_IDS.forEach((id) => {
    const team = state.teams[id];
    const card = document.createElement("section");
    card.className = "team";
    card.dataset.id = id;

    const name = document.createElement("input");
    name.className = "team-name";
    name.value = team.name;
    name.maxLength = 12;
    name.oninput = () => {
      team.name = name.value;
      save();
    };

    const score = document.createElement("div");
    score.className = "team-score";
    score.textContent = team.score[state.half];

    const btns = document.createElement("div");
    btns.className = "score-btns";
    const minus = document.createElement("button");
    minus.className = "minus";
    minus.textContent = "−" + step();
    minus.onclick = () => changeScore(id, -step());
    const plus = document.createElement("button");
    plus.className = "plus";
    plus.textContent = "+" + step();
    plus.onclick = () => changeScore(id, step());
    btns.append(minus, plus);

    const list = document.createElement("ul");
    list.className = "members";
    const mine = membersOf(id);
    if (!mine.length) {
      const hint = document.createElement("li");
      hint.className = "team-empty";
      hint.textContent = "팀원 없음";
      list.append(hint);
    }
    mine.forEach((m) => {
      const row = document.createElement("li");
      const nm = document.createElement("span");
      nm.className = "m-name";
      nm.textContent = m.name;
      const tt = document.createElement("span");
      tt.className = "m-total";
      tt.textContent = "누적 " + total(m);
      row.append(nm, tt);
      list.append(row);
    });

    card.append(name, score, btns, list);
    teamsEl.append(card);
  });
}

// 명단 다이얼로그: 현재 반(전반/후반)의 팀 배정을 버튼으로 바꾼다.
function renderRoster() {
  rosterHalf.textContent = HALF_LABEL[state.half];
  rosterList.replaceChildren();

  state.members.forEach((member) => {
    const row = document.createElement("div");
    row.className = "roster-row";

    const name = document.createElement("span");
    name.className = "m-name";
    name.textContent = member.name;

    const total_ = document.createElement("span");
    total_.className = "m-total";
    total_.textContent = "누적 " + total(member);

    const pick = document.createElement("div");
    pick.className = "pick";
    [null, ...TEAM_IDS].forEach((id) => {
      const b = document.createElement("button");
      b.textContent = id ? state.teams[id].name : "미배정";
      b.className = member.team[state.half] === id ? "on" : "";
      b.onclick = () => {
        member.team[state.half] = id;
        save();
        render();
      };
      pick.append(b);
    });

    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.onclick = () => {
      if (!confirm(`${member.name} 님을 명단에서 삭제할까요?`)) return;
      state.members = state.members.filter((m) => m.id !== member.id);
      save();
      render();
    };

    row.append(name, total_, pick, del);
    rosterList.append(row);
  });
}

// 개인 누적 순위: 합계 내림차순, 동점이면 명단에 먼저 추가된 순서.
function renderRanking() {
  const ranked = state.members
    .map((m, order) => ({ m, order }))
    .sort((a, b) => total(b.m) - total(a.m) || a.order - b.order);

  rankingBodies.forEach((b) => b.replaceChildren());
  rankingEmpty.hidden = ranked.length > 0;

  const cut = Math.ceil(ranked.length / 2);  // 13명을 2열로 나눠 스크롤 없이 보이게
  ranked.forEach(({ m }, i) => {
    const tr = document.createElement("tr");
    [
      MEDALS[i] || i + 1,
      m.name,
      m.personal.first,
      m.personal.second,
      total(m),
    ].forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    });
    rankingBodies[i < cut ? 0 : 1].append(tr);
  });
}

halvesEl.onclick = (e) => {
  const half = e.target.dataset.half;
  if (half) setHalf(half);
};

stepInput.oninput = () => {
  state.step = step();
  save();
  renderTeams();
};

document.getElementById("add-form").onsubmit = (e) => {
  e.preventDefault();
  const input = document.getElementById("name-input");
  const name = input.value.trim();
  if (!name) return;
  state.members.push({
    id: Date.now().toString(36),
    name,
    team: { first: null, second: null },
    personal: { first: 0, second: 0 },
  });
  input.value = "";
  save();
  render();
};

document.getElementById("open-roster").onclick = () => rosterDialog.showModal();
document.getElementById("open-ranking").onclick = () =>
  rankingDialog.showModal();
document.querySelectorAll("[data-close]").forEach((b) => {
  b.onclick = () => b.closest("dialog").close();
});

document.getElementById("reset-scores").onclick = () => {
  if (
    !confirm(
      "팀 점수와 개인 누적 점수를 모두 0으로 되돌릴까요? (명단과 팀 배정은 유지)",
    )
  )
    return;
  TEAM_IDS.forEach((id) => {
    state.teams[id].score = { first: 0, second: 0 };
  });
  state.members.forEach((m) => {
    m.personal = { first: 0, second: 0 };
  });
  save();
  render();
};

document.getElementById("clear-all").onclick = () => {
  if (!confirm("명단과 점수를 전부 지우고 처음부터 시작할까요?")) return;
  const names = {
    A: state.teams.A.name,
    B: state.teams.B.name,
    C: state.teams.C.name,
  };
  state = blankState();
  TEAM_IDS.forEach((id) => {
    state.teams[id].name = names[id];
  });
  stepInput.value = state.step;
  save();
  render();
};

load();
render();

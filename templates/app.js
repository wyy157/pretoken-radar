"use strict";

const data = window.__PRETOKEN_DATA__ || { protocols: [] };
const protocols = data.protocols;

const els = {
  meta: document.getElementById("meta"),
  disclaimer: document.getElementById("disclaimer"),
  search: document.getElementById("search"),
  category: document.getElementById("category"),
  chain: document.getElementById("chain"),
  count: document.getElementById("count"),
  tbody: document.querySelector("#board tbody"),
  detail: document.getElementById("detail"),
};

els.meta.textContent =
  `Generated ${data.generatedAt} · source: ${data.source} · ` +
  `${data.totalScanned} protocols scanned, ${protocols.length} ranked`;
els.disclaimer.textContent = data.disclaimer;

function fillOptions(select, values) {
  for (const value of [...new Set(values)].sort()) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
}
fillOptions(els.category, protocols.map((p) => p.category));
fillOptions(els.chain, protocols.flatMap((p) => p.chains));

const usd = (v) =>
  v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B`
  : v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M`
  : v >= 1e3 ? `$${(v / 1e3).toFixed(2)}K`
  : `$${v.toFixed(0)}`;
const pct = (v) => (v === null ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);

let sortKey = "rank";
let sortDir = 1;
let selectedSlug = null;

function visible() {
  const q = els.search.value.trim().toLowerCase();
  const category = els.category.value;
  const chain = els.chain.value;
  const rows = protocols.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!category || p.category === category) &&
      (!chain || p.chains.includes(chain)),
  );
  rows.sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    if (typeof av === "string") return sortDir * av.localeCompare(bv);
    return sortDir * ((av ?? -Infinity) - (bv ?? -Infinity));
  });
  return rows;
}

function render() {
  const rows = visible();
  els.count.textContent = `${rows.length} shown`;
  els.tbody.replaceChildren(
    ...rows.map((p) => {
      const tr = document.createElement("tr");
      if (p.slug === selectedSlug) tr.className = "selected";
      const cells = [
        [String(p.rank), "num"],
        [p.name, ""],
        [p.category, ""],
        [usd(p.tvl), "num"],
        [pct(p.change7d), `num ${p.change7d > 0 ? "pos" : p.change7d < 0 ? "neg" : ""}`],
        [p.ageYears === null ? "n/a" : `${p.ageYears.toFixed(1)}y`, "num"],
        [p.score.toFixed(3), "num"],
        [`${p.multiple.toFixed(2)}x`, "num"],
        [usd(p.impliedValue), "num"],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement("td");
        td.textContent = text;
        if (cls) td.className = cls;
        tr.append(td);
      }
      tr.addEventListener("click", () => showDetail(p));
      return tr;
    }),
  );
}

function bar(label, value) {
  const row = document.createElement("div");
  row.className = "bar-row";
  const name = document.createElement("span");
  name.textContent = label;
  const track = document.createElement("div");
  track.className = "bar";
  const fill = document.createElement("div");
  fill.style.width = `${Math.round(value * 100)}%`;
  track.append(fill);
  const num = document.createElement("span");
  num.textContent = value.toFixed(2);
  row.append(name, track, num);
  return row;
}

function showDetail(p) {
  selectedSlug = p.slug;
  render();

  const title = document.createElement("h2");
  title.textContent = `#${p.rank} ${p.name}`;
  const sub = document.createElement("p");
  sub.className = "meta";
  sub.textContent =
    `${p.category} · ${p.chains.join(", ") || "no chain recorded"} · ` +
    `TVL ${usd(p.tvl)} · implied ${usd(p.impliedValue)} (${p.multiple.toFixed(2)}x)`;

  const parts = [title, sub];
  if (p.url) {
    const linkP = document.createElement("p");
    const a = document.createElement("a");
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = p.url;
    linkP.append(a);
    parts.push(linkP);
  }

  const scoreTitle = document.createElement("h3");
  scoreTitle.textContent = `Score ${p.score.toFixed(3)}`;
  parts.push(
    scoreTitle,
    bar("TVL", p.components.tvl),
    bar("Growth", p.components.growth),
    bar("Age", p.components.age),
  );

  const checklistTitle = document.createElement("h3");
  checklistTitle.textContent = "Research checklist";
  const ul = document.createElement("ul");
  for (const step of p.checklist) {
    const li = document.createElement("li");
    li.textContent = step;
    ul.append(li);
  }
  parts.push(checklistTitle, ul);
  els.detail.replaceChildren(...parts);
}

for (const th of document.querySelectorAll("#board th")) {
  th.addEventListener("click", () => {
    const key = th.dataset.key;
    if (sortKey === key) sortDir = -sortDir;
    else {
      sortKey = key;
      sortDir = key === "name" || key === "category" ? 1 : -1;
      if (key === "rank") sortDir = 1;
    }
    render();
  });
}
for (const el of [els.search, els.category, els.chain]) {
  el.addEventListener("input", render);
}
render();

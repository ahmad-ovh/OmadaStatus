interface Row {
  method: string; path: string; operationId: string; summary: string; tag: string;
  documentedIn: number[]; deprecated: boolean; sunset?: string; replacedBy?: string;
}

const PAGE = 40;
const form = document.querySelector<HTMLFormElement>("#filters")!;
const list = document.querySelector<HTMLUListElement>("#results")!;
const count = document.querySelector<HTMLElement>("#count")!;
const more = document.querySelector<HTMLButtonElement>("#more")!;
const state = document.querySelector<HTMLElement>("#state")!;
const clear = document.querySelector<HTMLButtonElement>("#clear")!;
const reset = document.querySelector<HTMLButtonElement>("#reset")!;
const reload = document.querySelector<HTMLButtonElement>("#reload")!;
const active = document.querySelector<HTMLElement>("#active")!;
const drawer = document.querySelector<HTMLDetailsElement>(".filters")!;
const query = form.elements.namedItem("q") as HTMLInputElement;
const presets = [...document.querySelectorAll<HTMLButtonElement>("[data-set]")];
const FILTERS = ["in", "not", "sunset"];
const docs = JSON.parse(list.dataset["docs"]!) as [id: string, group: string, version: string][];
const ORDER = ["Software", "Hardware (OC)", "Cloud (CBC)", "Fusion Network", "Fusion OS", "Fusion Guard"];
const groups = [...new Set(docs.map(([, group]) => group))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

let columns: string[] = [];
let rows: { row: Row; text: string; matcher: RegExp }[] = [];
let matches: Row[] = [];
let shown = 0;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Long paths should break after a slash, not inside a word.
function breakable<T extends HTMLElement>(node: T, text: string): T {
  for (const part of text.split(/(?<=\/)/)) {
    node.append(part);
    if (part.endsWith("/")) node.append(element("wbr"));
  }
  return node;
}

function ports(row: Row): HTMLDivElement {
  const lit = new Set(row.documentedIn.map((column) => columns[column]));
  const tray = element("div", "tray");
  const banks = element("ul", "banks");
  const details = element("details", "versions");
  const summary = element("summary", "", "Versions");
  summary.setAttribute("aria-label", `Versions documenting ${row.method} ${row.path}`);
  const exact = element("dl");
  for (const group of groups) {
    const versions = docs.filter(([, name]) => name === group);
    const on = versions.filter(([id]) => lit.has(id)).map(([, , version]) => version);
    const bank = element("li");
    const label = element("span", "bank-label", `${group} `);
    label.append(element("span", "fraction", `${on.length}/${versions.length}`));
    const strip = element("span", "strip");
    strip.setAttribute("aria-hidden", "true");
    for (const [id] of versions) strip.append(element("span", lit.has(id) ? "port on" : "port"));
    bank.append(label, strip);
    banks.append(bank);
    exact.append(element("dt", "", group), element("dd", on.length ? "" : "muted", on.map((version) => version.replace(" ", "\u00a0")).join(", ") || "not documented"));
  }
  details.append(summary, exact);
  tray.append(banks, details);
  return tray;
}

function badge(kind: "warn" | "bad", symbol: string, text: string): HTMLSpanElement {
  const node = element("span", `badge ${kind}`);
  const mark = element("span", "", symbol);
  mark.setAttribute("aria-hidden", "true");
  node.append(mark, ` ${text}`);
  return node;
}

function render(row: Row): HTMLLIElement {
  const item = element("li");
  const head = element("div", "op-head");
  head.append(element("span", "method", row.method), breakable(element("span", "path"), row.path));
  item.append(head, element("p", "muted", row.summary));
  if (row.sunset || row.deprecated) {
    const note = element("p", "notice");
    note.append(badge("warn", "!", row.sunset ? `Sunset date ${row.sunset}` : "Deprecated, no sunset date given"), " ");
    if (row.replacedBy) note.append("Replaced by ", breakable(element("code"), row.replacedBy));
    else note.append("The docs name no replacement.");
    item.append(note);
  }
  item.append(ports(row));
  return item;
}

function showMore(): void {
  list.append(...matches.slice(shown, shown + PAGE).map(render));
  shown = Math.min(shown + PAGE, matches.length);
  more.hidden = shown >= matches.length;
}

function currentFilters(): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) if (typeof value === "string" && value.trim()) params.set(key, value.trim());
  return params;
}

function update(): void {
  const params = currentFilters();
  const filtering = FILTERS.filter((key) => params.has(key)).length;
  active.textContent = filtering ? ` (${filtering})` : "";
  clear.hidden = !filtering;
  for (const button of presets) {
    const preset = new URLSearchParams(button.dataset["set"]);
    button.setAttribute("aria-pressed", String(FILTERS.every((key) => params.get(key) === preset.get(key))));
  }
  history.replaceState(null, "", params.size ? `?${params}` : location.pathname);

  const search = params.get("q") ?? "";
  // A pasted request carries real ids, so compare it with each documented path as a pattern.
  const pasted = /\/openapi\/v\d+\/[^\s?#]+/.exec(search)?.[0].replace(/\/$/, "");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const method = /^(get|post|put|patch|delete)\s/i.exec(search)?.[1]?.toUpperCase();
  const has = columns.indexOf(params.get("in") ?? "");
  const lacks = columns.indexOf(params.get("not") ?? "");
  const filter = (test: (entry: (typeof rows)[number]) => boolean) => rows.filter((entry) => {
    const { row } = entry;
    return (has < 0 || row.documentedIn.includes(has)) && (lacks < 0 || !row.documentedIn.includes(lacks)) && (!params.has("sunset") || row.sunset) && test(entry);
  }).map(({ row }) => row);

  matches = pasted ? filter(({ row, matcher }) => (!method || row.method === method) && matcher.test(pasted)) : [];
  const byPattern = matches.length > 0;
  if (!matches.length) matches = filter(({ text }) => words.every((word) => text.includes(word)));

  shown = 0;
  list.replaceChildren();
  list.hidden = matches.length === 0;
  const found = `${matches.length.toLocaleString("en")} ${matches.length === 1 ? "operation" : "operations"}`;
  count.textContent = matches.length
    ? `${byPattern ? "Matched path pattern · " : ""}${found}`
    : "No documented operation matches. Check the path, or clear a filter.";
  state.className = matches.length ? "" : "panel empty";
  reset.hidden = matches.length > 0;
  showMore();
}

function restore(params: URLSearchParams): void {
  form.reset();
  for (const [key, value] of params) {
    const field = form.elements.namedItem(key);
    if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = true;
    else if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = value;
  }
  update();
}

function withoutFilters(): URLSearchParams {
  const params = currentFilters();
  for (const key of FILTERS) params.delete(key);
  return params;
}

const wide = matchMedia("(min-width: 40.01rem)");
drawer.open = wide.matches;
wide.addEventListener("change", () => { drawer.open = wide.matches; });

document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  query.focus();
});
reload.addEventListener("click", () => location.reload());

try {
  const response = await fetch("/data/compatibility.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as { columns: string[]; rows: Row[] };
  columns = data.columns;
  rows = data.rows.map((row) => ({
    row,
    text: `${row.method} ${row.path} ${row.summary} ${row.operationId} ${row.tag}`.toLowerCase(),
    matcher: new RegExp(`^${row.path.split(/\{[^}]+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^/]+")}$`),
  }));
  let timer = 0;
  form.addEventListener("input", () => { clearTimeout(timer); timer = window.setTimeout(update, 120); });
  form.addEventListener("submit", (event) => { event.preventDefault(); update(); });
  more.addEventListener("click", showMore);
  for (const button of presets) {
    button.addEventListener("click", () => restore(button.getAttribute("aria-pressed") === "true" ? withoutFilters() : new URLSearchParams(button.dataset["set"])));
  }
  clear.addEventListener("click", () => {
    restore(withoutFilters());
    query.focus();
  });
  reset.addEventListener("click", () => {
    restore(new URLSearchParams());
    query.focus();
  });
  restore(new URLSearchParams(location.search));
} catch {
  list.hidden = true;
  state.className = "panel error";
  count.replaceChildren(badge("bad", "×", "Error"), " The operation list didn't load. Reload the page to try again.");
  reload.hidden = false;
}

export {};

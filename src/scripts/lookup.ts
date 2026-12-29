interface Row {
  method: string; path: string; operationId: string; summary: string; tag: string;
  documentedIn: number[]; deprecated: boolean; sunset?: string; replacedBy?: string;
}

const PAGE = 40;
const form = document.querySelector<HTMLFormElement>("#filters")!;
const list = document.querySelector<HTMLUListElement>("#results")!;
const count = document.querySelector<HTMLElement>("#count")!;
const more = document.querySelector<HTMLButtonElement>("#more")!;
const docs = JSON.parse(list.dataset["docs"]!) as [id: string, group: string, version: string][];
const groups = [...new Set(docs.map(([, group]) => group))];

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

function ports(row: Row): HTMLUListElement {
  const lit = new Set(row.documentedIn.map((column) => columns[column]));
  const strip = element("ul", "ports");
  for (const group of groups) {
    const versions = docs.filter(([, name]) => name === group);
    const item = element("li");
    const strand = element("span");
    const on = versions.filter(([id]) => lit.has(id)).map(([, , version]) => version);
    strand.setAttribute("role", "img");
    strand.setAttribute("aria-label", on.length ? `documented in ${on.join(", ")}` : "not documented");
    for (const [id, , version] of versions) {
      const port = element("span", lit.has(id) ? "port on" : "port");
      port.title = `${group} ${version}: ${lit.has(id) ? "documented" : "not documented"}`;
      strand.append(port);
    }
    item.append(element("span", "", group), strand);
    strip.append(item);
  }
  return strip;
}

function render(row: Row): HTMLLIElement {
  const item = element("li");
  const title = element("div", "path");
  title.append(element("span", "method", row.method), document.createTextNode(row.path));
  item.append(title, element("p", "muted", row.summary));
  if (row.sunset || row.deprecated) {
    const note = row.sunset ? `Sunset date ${row.sunset}.` : "Deprecated, no sunset date given.";
    item.append(element("p", "amber", `${note} ${row.replacedBy ? `Replaced by ${row.replacedBy}` : "The docs name no replacement."}`));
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
  history.replaceState(null, "", params.size ? `?${params}` : location.pathname);

  const query = params.get("q") ?? "";
  // A pasted request carries real ids, so compare it with each documented path as a pattern.
  const pasted = /\/openapi\/v\d+\/[^\s?#]+/.exec(query)?.[0].replace(/\/$/, "");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const method = /^(get|post|put|patch|delete)\s/i.exec(query)?.[1]?.toUpperCase();
  const has = columns.indexOf(params.get("in") ?? "");
  const lacks = columns.indexOf(params.get("not") ?? "");
  const filter = (test: (entry: (typeof rows)[number]) => boolean) => rows.filter((entry) => {
    const { row } = entry;
    return (has < 0 || row.documentedIn.includes(has)) && (lacks < 0 || !row.documentedIn.includes(lacks)) && (!params.has("sunset") || row.sunset) && test(entry);
  }).map(({ row }) => row);

  matches = pasted ? filter(({ row, matcher }) => (!method || row.method === method) && matcher.test(pasted)) : [];
  if (!matches.length) matches = filter(({ text }) => words.every((word) => text.includes(word)));

  shown = 0;
  list.replaceChildren();
  list.hidden = matches.length === 0;
  count.textContent = matches.length
    ? `${matches.length.toLocaleString("en")} ${matches.length === 1 ? "operation" : "operations"}`
    : "No documented operation matches. Check the path, or clear a filter.";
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
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-set]")) {
    button.addEventListener("click", () => restore(new URLSearchParams(button.dataset["set"])));
  }
  restore(new URLSearchParams(location.search));
} catch {
  count.textContent = "The operation list didn't load. Reload the page to try again.";
}

export {};

export const FIELDS = {
  name: "ชื่อตัวละคร", hp: "HP ปัจจุบัน", hpMax: "HP สูงสุด", ac: "AC",
  classLevel: "Class / Level", species: "Species", background: "Background"
};

export function parseCSV(text) {
  const rows = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
    else if (c === "\n") { rows.at(-1).push(cell); cell = ""; rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  rows.at(-1).push(cell);
  return rows;
}

// "AB12" หรือหลายช่อง "C6,D6"
export function readCells(rows, refs) {
  return refs.split(",").map(ref => {
    const m = ref.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
    if (!m) return "";
    const col = [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    return (rows[m[2] - 1]?.[col] ?? "").trim();
  }).filter(Boolean).join(" ");
}

export async function loadCharacter(sheetUrl, cells) {
  const id = sheetUrl.match(/\/d\/([\w-]+)/)?.[1];
  if (!id) throw new Error("ลิงก์ชีตไม่ถูกต้อง");
  const gid = sheetUrl.match(/gid=(\d+)/)?.[1] ?? "0";
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`, { cache: "no-store" });
  if (!res.ok || !res.headers.get("content-type")?.includes("csv"))
    throw new Error("อ่านชีตไม่ได้ ให้แชร์เป็น \"ทุกคนที่มีลิงก์ดูได้\"");
  const rows = parseCSV(await res.text());
  return Object.fromEntries(Object.keys(FIELDS).map(k => [k, readCells(rows, cells[k] || "")]));
}

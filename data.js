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

// อ่านทีละช่องผ่าน gviz ของ Google
export async function loadCharacter(sheetUrl, cells) {
  const id = sheetUrl.match(/\/d\/([\w-]+)/)?.[1];
  if (!id) throw new Error("ลิงก์ชีตไม่ถูกต้อง");
  const gid = sheetUrl.match(/gid=(\d+)/)?.[1] ?? "0";

  async function cell(ref) {
    const range = ref.trim().toUpperCase();
    if (!/^[A-Z]+\d+$/.test(range)) return "";
    const url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=0&gid=${gid}&range=${range}`;
    let res;
    try { res = await fetch(url, { cache: "no-store", credentials: "omit" }); }
    catch { throw new Error("เบราว์เซอร์เชื่อมต่อ Google ไม่ได้ (อาจถูกตัวบล็อกโฆษณาหรือการแชร์ขวางไว้)"); }
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.includes("csv"))
      throw new Error(`อ่านชีตไม่ได้ (รหัส ${res.status}, ${type.split(";")[0]})`);
    return parseCSV(await res.text())[0][0].trim();
  }

  const entries = await Promise.all(Object.keys(FIELDS).map(async k => {
    const values = await Promise.all((cells[k] || "").split(",").map(cell));
    return [k, values.filter(Boolean).join(" ")];
  }));
  return Object.fromEntries(entries);
}

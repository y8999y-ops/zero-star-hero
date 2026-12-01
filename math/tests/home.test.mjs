// 家園（src/home.js，企劃書 8b.2）：格子擺放、舊存檔轉換、寵物找路
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { useFurniture, homeOf, canPlace, placeItem, removeItem, flipItem, blockedCell, findPath, roomFree, itemAt, ROOM, plantStage, plantLeft } from "../src/home.js";

const FURN = ["f_books", "f_urn", "f_crystal", "f_scope", "f_lamp", "f_planter"].map((id) => ({ id, name: id, art: "x" }));
useFurniture(FURN);

test("舊存檔 s.room 轉成格子：每件都放到空格、不疊、不擋床門，獎盃架掛在牆上", () => {
  const s = { owned: FURN.map((f) => f.id), room: FURN.map((f) => f.id) };
  const H = homeOf(s);
  const floor = H.layout.filter((i) => i.y >= 0);
  assert.equal(floor.length, 6);
  assert.equal(new Set(floor.map((i) => `${i.x},${i.y}`)).size, 6);
  for (const i of floor) assert.ok(!blockedCell(i.x, i.y), `${i.id} 擋到了`);
  assert.ok(H.layout.some((i) => i.id === "w_trophy" && i.y === -1));
  assert.equal(homeOf(s), H, "第二次不再轉");
});

test("沒佈置過的舊存檔：買過的全部擺出來；收起過的不擺", () => {
  assert.equal(homeOf({ owned: ["f_books", "f_lamp"] }).layout.filter((i) => i.y >= 0).length, 2);
  assert.equal(homeOf({ owned: ["f_books", "f_lamp"], room: ["f_lamp"] }).layout.filter((i) => i.y >= 0).length, 1);
});

test("擺放規則：地板家具不能掛牆、牆上的不能放地板、不能疊、床門不能放；搬、轉、收", () => {
  const s = { owned: ["f_books", "f_urn"], room: [] };
  const H = homeOf(s);
  assert.ok(!canPlace(H, "f_books", 0, 1), "床");
  assert.ok(!canPlace(H, "f_books", 7, 0), "門口");
  assert.ok(!canPlace(H, "f_books", 0, -1), "地板家具不能掛牆");
  assert.ok(!canPlace(H, "w_frame", 4, 0), "牆上的不能放地板");
  assert.ok(placeItem(H, "f_books", 4, 0));
  assert.ok(!placeItem(H, "f_urn", 4, 0), "不能疊");
  assert.ok(placeItem(H, "f_books", 5, 0), "搬");
  assert.equal(itemAt(H, 4, 0), null);
  assert.equal(flipItem(H, "f_books").flip, true);
  assert.ok(!placeItem(H, "w_frame", 2, -1), "獎盃架佔著");
  assert.ok(placeItem(H, "w_frame", 0, -1));
  removeItem(H, "f_books");
  assert.equal(H.layout.some((i) => i.id === "f_books"), false);
});

test("寵物找路：繞過家具，走不到就回 null", () => {
  const H = homeOf({ owned: ["f_books", "f_urn", "f_crystal"], room: [] });
  placeItem(H, "f_books", 5, 0); placeItem(H, "f_urn", 5, 1);
  const free = roomFree(H);
  const p = findPath(ROOM.cols, ROOM.rows, free, { x: 4, y: 0 }, { x: 6, y: 0 });
  assert.ok(p && p.every((c) => free(c.x, c.y)));
  assert.ok(p.some((c) => c.y === 2), "要從前排繞過去");
  placeItem(H, "f_crystal", 5, 2);
  assert.equal(findPath(ROOM.cols, ROOM.rows, free, { x: 4, y: 0 }, { x: 6, y: 0 }), null);
});

test("數晶盆栽：每答對 15 題長大一階，最多第 4 階", () => {
  const s = { diary: { a: { ok: 10 } }, plant: { base: 10 } };
  assert.equal(plantStage({}), -1);
  assert.equal(plantStage(s), 0);
  assert.equal(plantLeft(s), 15);
  s.diary.b = { ok: 31 };
  assert.equal(plantStage(s), 2);
  s.diary.c = { ok: 100 };
  assert.equal(plantStage(s), 4);
});

test("新買的家具下次進房間自動擺出來；收起來的不會被擺回去（H.seen）", () => {
  const s = { owned: ["f_books"], room: ["f_books"] };
  const H = homeOf(s);
  assert.deepEqual(H.seen, ["f_books"]);
  removeItem(H, "f_books");
  s.owned.push("f_lamp");
  homeOf(s);
  assert.ok(H.layout.some((i) => i.id === "f_lamp" && i.y >= 0 && !blockedCell(i.x, i.y)), "新買的星星燈擺出來了");
  assert.ok(!H.layout.some((i) => i.id === "f_books"), "收起來的魔法書還是收著");
  // 沒有 seen 的存檔（這欄加上去之前）：現有的都算看過，不會突然擺出來
  const s2 = { owned: ["f_books", "f_urn"], home: { layout: [], wall: "mint", floor: "rug" } };
  assert.equal(homeOf(s2).layout.length, 0);
  assert.deepEqual(s2.home.seen, ["f_books", "f_urn"]);
});

test("壞掉的 layout 會被整理：重複、疊在同一格、擋床、牆地放錯、超出格子", () => {
  const s = { owned: ["f_books", "f_urn", "f_lamp"], home: { layout: [
    { id: "f_books", x: 4, y: 0 }, { id: "f_books", x: 5, y: 0 }, { id: "f_urn", x: 4, y: 0 },
    { id: "f_lamp", x: 0, y: 1 }, { id: "w_frame", x: 3, y: 1 }, { id: "w_trophy", x: 9, y: -1 }, null, { id: "f_scope", x: 6, y: 2 },
  ] } };
  const H = homeOf(s);
  assert.deepEqual(H.layout.map((i) => `${i.id}@${i.x},${i.y}`), ["f_books@4,0"]);
  assert.equal(H.wall, "cream");
});

test("家具清單還沒交進來時，不會把地板家具當成沒買而刪掉", () => {
  useFurniture([]);
  try {
    const s = { owned: ["f_books"], home: { layout: [{ id: "f_books", x: 4, y: 0, flip: false }], wall: "cream", floor: "wood", seen: ["f_books"] } };
    assert.equal(homeOf(s).layout.length, 1);
  } finally { useFurniture(FURN); }
});

test("盆栽：雲端換回舊存檔、base 比總數大時當成剛種下", () => {
  const s = { diary: { a: { ok: 5 } }, plant: { base: 40 } };
  assert.equal(plantStage(s), 0);
  assert.equal(plantLeft(s), 15);
});

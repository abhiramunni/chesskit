/* ChessKit headless QA — jsdom. Run: node qa-test.js (from ~/workspace/publish/chesskit) */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("./qa/node_modules/jsdom");

const DIR = __dirname;
const pubHtml = fs.readFileSync(path.join(DIR, "index-publish.html"), "utf8");
const localHtml = fs.readFileSync(path.join(DIR, "index.html"), "utf8");

let pass = 0, fail = 0;
const fails = [];
function t(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; fails.push(name + (extra !== undefined ? " :: " + extra : "")); console.log("FAIL:", name, extra !== undefined ? extra : ""); }
}
function eq(name, got, want) { t(name, got === want, "got " + JSON.stringify(got) + ", want " + JSON.stringify(want)); }

const errors = [];
function makeDom(html) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => { const m = String(e.detail && e.detail.stack || e.message || e); if (/getContext/.test(m)) return; errors.push("jsdomError: " + m); });
  vc.on("error", e => errors.push("console.error: " + e));
  return new JSDOM(html, {
    url: "https://abhiramunni.github.io/chesskit/",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      window.localStorage.setItem("chesskit-v1", JSON.stringify({
        seenIntro: true, coachDone: true, puzzleSolved: {}, streak: 0,
        lastPuzzleDay: "", games: [], samples: false, quizBest: null
      }));
    }
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  /* ---- 0. file-level checks ---- */
  t("publish file references hero webp (not data URI)", pubHtml.includes("chesskit-hero.webp") && !pubHtml.includes("data:image/webp;base64"));
  t("publish file references flatlay webp", pubHtml.includes("chesskit-flatlay.webp"));
  const scriptPub = /<script>([\s\S]*?)<\/script>/.exec(pubHtml)[1];
  const scriptLocal = /<script>([\s\S]*?)<\/script>/.exec(localHtml)[1];
  eq("script identical in index.html and index-publish.html", scriptPub, scriptLocal);
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  t("no pictographic emoji/dingbats in publish file", !emojiRe.test(pubHtml));
  t("no __HERO__/__FLATLAY__ placeholders left", !pubHtml.includes("__HERO__") && !pubHtml.includes("__FLATLAY__"));
  t("no lorem ipsum", !/lorem ipsum/i.test(pubHtml));

  const dom = makeDom(pubHtml);
  const w = dom.window, d = w.document;
  const $ = s => d.querySelector(s);
  const $$ = s => Array.from(d.querySelectorAll(s));
  const click = el => { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); };
  const sq = (board, name) => board.querySelector('[data-sq="' + name + '"]');

  /* ---- 1. shell renders ---- */
  eq("title", d.title, "ChessKit — Learn Chess the Fun Way");
  t("intro overlay exists", !!$("#intro"));
  t("header logo present", !!$(".logo") && $(".logo").textContent.includes("ChessKit"));
  t("streak chip present", $("#streakChip").textContent.includes("0-day streak"));
  t("hero image is the webp file", $(".hero img").getAttribute("src") === "chesskit-hero.webp");
  t("flatlay image is the webp file", $(".band img").getAttribute("src") === "chesskit-flatlay.webp");
  t("championship strip mentions Gukesh Game 7 draw", $(".wcc").textContent.includes("Game 7 drawn"));
  t("all 6 sections present", ["#board", "#openings", "#tactics", "#log", "#quiz", "#guides"].every(id => !!$(id)));

  /* ---- 2. puzzle board renders ---- */
  const board = $("#puzzleBoard");
  eq("puzzle board has 64 squares", board.querySelectorAll(".sq").length, 64);
  eq("puzzle 1 shows 6 pieces (king + 3 pawns black, rook + king white)", board.querySelectorAll(".sq svg").length, 6);
  eq("3 puzzle tabs", $$("#puzzleTabs .tab").length, 3);
  eq("default puzzle is Back-rank mate", $("#pzName").textContent, "Back-rank mate");
  eq("default goal Mate in 1", $("#pzGoal").textContent, "Mate in 1");

  /* ---- 3. puzzle 1: wrong piece gives no hints, then Ra8# solves ---- */
  click(sq(board, "g1"));
  t("king g1 has no winning move (no hints)", board.querySelectorAll(".sq.hint").length === 0);
  t("info feedback shown for dead piece", $("#pzFeed").classList.contains("info"));
  click(sq(board, "a1"));
  eq("rook a1 hints exactly a8", Array.from(board.querySelectorAll(".sq.hint")).map(e => e.getAttribute("data-sq")).join(","), "a8");
  click(sq(board, "a8"));
  await sleep(50);
  t("puzzle 1 solved badge visible", $("#pzSolved").style.display !== "none");
  t("puzzle 1 feedback is good + mentions Checkmate", $("#pzFeed").classList.contains("good") && $("#pzFeed").textContent.includes("Checkmate"));
  t("move list shows Ra8#", $("#pzMoves").textContent.includes("Ra8#"));
  eq("solved count is 1 of 3", $("#pzCount").textContent, "1 of 3 puzzles solved");
  const saved1 = JSON.parse(w.localStorage.getItem("chesskit-v1"));
  t("puzzle 1 solved persisted in localStorage", saved1.puzzleSolved && saved1.puzzleSolved.p1 === true);

  /* ---- 4. puzzle 2: Ne7+ fork, black replies, Nxc8 wins queen ---- */
  click($$("#puzzleTabs .tab")[1]);
  eq("puzzle 2 name", $("#pzName").textContent, "The royal fork");
  eq("puzzle 2 pieces on board", board.querySelectorAll(".sq svg").length, 7);
  click(sq(board, "c6"));
  eq("knight c6 hints exactly e7", Array.from(board.querySelectorAll(".sq.hint")).map(e => e.getAttribute("data-sq")).join(","), "e7");
  click(sq(board, "e7"));
  await sleep(900);
  t("black replied Kh8 after Ne7+", $("#pzMoves").textContent.includes("Kh8"));
  click(sq(board, "e7"));
  eq("knight e7 hints exactly c8", Array.from(board.querySelectorAll(".sq.hint")).map(e => e.getAttribute("data-sq")).join(","), "c8");
  click(sq(board, "c8"));
  await sleep(50);
  t("puzzle 2 solved (queen won)", $("#pzFeed").classList.contains("good") && $("#pzFeed").textContent.includes("queen"));
  t("move list shows Nxc8", $("#pzMoves").textContent.includes("Nxc8"));
  eq("solved count is 2 of 3", $("#pzCount").textContent, "2 of 3 puzzles solved");

  /* ---- 5. puzzle 3: Qf8+ Rxf8 Rxf8# ---- */
  click($$("#puzzleTabs .tab")[2]);
  eq("puzzle 3 name", $("#pzName").textContent, "The queen sacrifice");
  eq("puzzle 3 pieces on board", board.querySelectorAll(".sq svg").length, 8);
  click(sq(board, "d6"));
  const hints3 = Array.from(board.querySelectorAll(".sq.hint")).map(e => e.getAttribute("data-sq")).sort().join(",");
  eq("queen d6 hints are e6 and f8", hints3, "e6,f8");
  click(sq(board, "f8"));
  await sleep(900);
  t("black replied Rxf8", $("#pzMoves").textContent.includes("Rxf8"));
  click(sq(board, "f1"));
  eq("rook f1 hints exactly f8", Array.from(board.querySelectorAll(".sq.hint")).map(e => e.getAttribute("data-sq")).join(","), "f8");
  click(sq(board, "f8"));
  await sleep(50);
  t("puzzle 3 solved with checkmate", $("#pzFeed").classList.contains("good") && $("#pzFeed").textContent.includes("Checkmate"));
  t("move list shows Rxf8#", $("#pzMoves").textContent.includes("Rxf8#"));
  eq("solved count is 3 of 3", $("#pzCount").textContent, "3 of 3 puzzles solved");
  const saved3 = JSON.parse(w.localStorage.getItem("chesskit-v1"));
  t("streak grew to 1 after all 3 solved same day", saved3.streak === 1);
  eq("streak chip shows 1-day", $("#streakChip").textContent, "1-day streak");

  /* ---- 6. hint + reset + solution ---- */
  click($$("#puzzleTabs .tab")[0]);
  click($("#pzHint"));
  t("hint shows back-rank text", $("#pzFeed").textContent.includes("back rank"));
  click($("#pzReset"));
  eq("reset clears move list", $("#pzMoves").textContent.includes("Your moves will appear here"), true);
  click($("#pzSolution"));
  await sleep(2200);
  t("solution auto-play solves puzzle 1", $("#pzFeed").classList.contains("good"));

  /* ---- 7. openings ---- */
  eq("4 opening cards", $$("#opCards .op-card").length, 4);
  click($$("#opCards .op-card")[1]);
  eq("Sicilian selected", $("#opName").textContent, "Sicilian Defence");
  eq("Sicilian ECO line", $("#opEco").textContent.includes("B20"), true);
  eq("opening board starts with 32 pieces", $("#opBoard").querySelectorAll(".sq svg").length, 32);
  for (let i = 0; i < 8; i++) click($("#opNext"));
  t("Next disabled at end of Sicilian line", $("#opNext").disabled === true);
  eq("Sicilian shows 8 move chips", $$("#opMoves .mv").length, 8);
  t("last Sicilian move is Nf6", $("#opMoves").textContent.includes("Nf6"));
  click($("#opPrev"));
  t("Prev re-enables Next", $("#opNext").disabled === false);
  click($("#opReset"));
  eq("opening reset: 0 moves played", $$("#opMoves .mv").filter(e => e.style.opacity !== "0.45").length, 0);
  click($$("#opCards .op-card")[3]);
  for (let i = 0; i < 8; i++) click($("#opNext"));
  t("London line completes without error", $("#opMoves").textContent.includes("c5"));

  /* ---- 8. tactics deck ---- */
  eq("6 tactic cards", $$("#tacGrid .tac").length, 6);
  $$("#tacGrid .tac").forEach((card, i) => {
    t("tactic " + (i + 1) + " mini board has 64 squares", card.querySelectorAll(".sq").length === 64);
  });
  t("fork + back-rank cards have Try buttons", $$("#tacGrid .tac .btn").length === 2);
  click($$("#tacGrid .tac .btn")[0]);
  await sleep(50);
  eq("Try fork loads puzzle 2", $("#pzName").textContent, "The royal fork");

  /* ---- 9. game log ---- */
  eq("3 seeded games", $$("#gameList .game-row").length, 3);
  eq("played stat 3", $("#stPlayed").textContent, "3");
  eq("wins stat 1", $("#stWins").textContent, "1");
  eq("score stat 50%", $("#stScore").textContent, "50%");
  eq("white win% 50%", $("#stWhite").textContent, "50%");
  t("chart canvas exists", !!$("#scoreChart"));
  $("input#gOpp").value = "Test Opp";
  $("select#gColour").value = "Black";
  $("select#gResult").value = "W";
  $("input#gOpening").value = "Italian Game";
  $("input#gDate").value = "2026-12-04";
  $("textarea#gNote").value = "QA game";
  $("#gameForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  eq("after add: 4 games", $$("#gameList .game-row").length, 4);
  eq("after add: wins 2", $("#stWins").textContent, "2");
  const firstDel = $("#gameList .game-row .del");
  click(firstDel);
  eq("after delete: 3 games", $$("#gameList .game-row").length, 3);

  /* ---- 10. quiz: 9/10 (Q2 wrong on purpose) ---- */
  t("quiz best starts empty", $("#quizBest").textContent.includes("–"));
  click($("#quizBegin"));
  t("quiz play visible", $("#quizPlay").style.display === "block");
  const answers = [2, 0, 2, 1, 1, 1, 1, 2, 0, 2]; // Q2 deliberately wrong
  for (let qi = 0; qi < 10; qi++) {
    eq("quiz question " + (qi + 1) + " counter", $("#quizCount").textContent, "Question " + (qi + 1) + " of 10");
    const opts = $$("#quizOpts .opt");
    eq("question " + (qi + 1) + " has 4 options", opts.length, 4);
    click(opts[answers[qi]]);
    await sleep(20);
    t("question " + (qi + 1) + " explanation shown", $("#quizExpl").classList.contains("show"));
    t("question " + (qi + 1) + " Next enabled", $("#quizNext").disabled === false);
    click($("#quizNext"));
    await sleep(20);
  }
  t("quiz done screen visible", $("#quizDone").style.display === "block");
  eq("final score 9 of 10", $("#quizFinal").textContent, "You scored 9 out of 10.");
  eq("level is Strong club player", $("#quizLevel").textContent, "Strong club player");
  const savedQ = JSON.parse(w.localStorage.getItem("chesskit-v1"));
  eq("best score 9 persisted", savedQ.quizBest, 9);
  click($("#quizRetry"));
  eq("retry restarts at question 1", $("#quizCount").textContent, "Question 1 of 10");
  eq("retry resets score", $("#quizScore").textContent, "Score: 0");

  /* ---- 11. guides ---- */
  eq("6 guides", $$("#guideList .guide").length, 6);
  click($("#guideList .guide button"));
  t("first guide opens", $("#guideList .guide").classList.contains("open"));
  t("castling guide mentions rook hops over king", $$("#guideList .guide .body")[1].textContent.includes("rook hops over it"));

  /* ---- 12. settings ---- */
  click($("#copySummary"));
  await sleep(50);
  t("copy summary does not throw", true);
  click($("#removeSamples"));
  await sleep(50);
  eq("remove samples leaves 0 games (QA game was deleted in the step above)", $$("#gameList .game-row").length, 0);
  t("empty log message shows after removing samples", $("#logEmpty").style.display === "block");
  click($("#eraseAll"));
  eq("erase arms on first tap", $("#eraseAll").textContent, "Tap again to erase");
  click($("#eraseAll"));
  await sleep(50);
  eq("erase clears games", $$("#gameList .game-row").length, 0);
  t("erase shows empty log message", $("#logEmpty").style.display === "block");
  eq("erase resets streak chip", $("#streakChip").textContent, "0-day streak");

  /* ---- 13. no uncaught JS errors ---- */
  await sleep(300);
  t("zero uncaught JS errors", errors.length === 0, errors.slice(0, 3).join(" | "));

  console.log("\nQA: " + pass + "/" + (pass + fail) + " passed, " + fail + " failed.");
  if (fail) { console.log("Failed:\n- " + fails.join("\n- ")); process.exit(1); }
}

main().catch(e => { console.error("QA harness error:", e); process.exit(1); });

import test from "node:test";
import assert from "node:assert/strict";
import { csvToLeaderboard, parseCsv, parseTimeToMs } from "../api/leaderboard.js";

test("parses quoted CSV cells", () => {
  assert.deepEqual(parseCsv('Team no,Team Name,Members,Time\n1,"Blue, Jets","Dias, Sarah",12.4'), [
    ["Team no", "Team Name", "Members", "Time"],
    ["1", "Blue, Jets", "Dias, Sarah", "12.4"]
  ]);
});

test("parses common race time formats to milliseconds", () => {
  assert.equal(parseTimeToMs("12.84"), 12840);
  assert.equal(parseTimeToMs("00:12.84"), 12840);
  assert.equal(parseTimeToMs("1:05.42"), 65420);
});

test("sorts leaderboard by fastest time and keeps the top 10", () => {
  const csv = `Team no,Team Name,Members,Time
7,Fast Team,A; B,12.00
9,Slow Team,C; D,15.00
8,Middle Team,E; F,13.00
10,Invalid Team,G; H,nope`;

  assert.deepEqual(
    csvToLeaderboard(csv).map((entry) => entry.name),
    ["Fast Team", "Middle Team", "Slow Team"]
  );
});

test("displays team name and formatted team label without member names", () => {
  const csv = `Team no,Team Name,Members,Time
4,Yellow Bolts,"Sarah, Ishara",13.34`;
  const [entry] = csvToLeaderboard(csv);

  assert.equal(entry.name, "Yellow Bolts");
  assert.equal(entry.teamLabel, "Team 04");
  assert.equal(entry.time, "0:13.34");
  assert.equal(Object.hasOwn(entry, "members"), false);
});

test("uses the best valid time across three attempts", () => {
  const csv = `Team no,Team Name,Members,Time 1,Time 2,Time 3
1,Alpha,A; B,12.20,,11.90
2,Beta,C; D,,10.50,
3,Gamma,E; F,,,`;

  const entries = csvToLeaderboard(csv);

  assert.deepEqual(
    entries.map((entry) => `${entry.name}:${entry.time}`),
    ["Beta:0:10.50", "Alpha:0:11.90"]
  );
  assert.equal(entries[1].rawTime, "11.90");
});

test("finds team headers below rows above the table", () => {
  const csv = `Event,Practice

Team no,Team Name,Members,Time
11,Orbit Runners,A; B,00:14.25`;

  assert.equal(csvToLeaderboard(csv)[0].name, "Orbit Runners");
  assert.equal(csvToLeaderboard(csv)[0].teamLabel, "Team 11");
});

const DEFAULT_SHEET_ID = "1Oo8j4Z-qY5i1IAATClKC5hHLDaI938Ie1yjP9ZzFmn4";
const DEFAULT_SHEET_NAME = "Data";
const DEFAULT_CSV_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(DEFAULT_SHEET_NAME)}`;

const SAMPLE_CSV = `Team no,Team Name,Members,Time
1,Red Falcons,"Maya, Dinuka",00:12.84
2,Blue Jets,"Anika, Ruwan",00:13.02
3,Green Sparks,"Nethmi, Kavindu",00:13.10
4,Yellow Bolts,"Sarah, Ishara",00:13.34
5,Silver Strikers,"Navin, Amaya",00:13.58
6,Crimson Crew,"Rashan, Tharushi",00:13.91
7,Velocity Nine,"Imesha, Sahan",00:14.02
8,Orbit Runners,"Yasiru, Kaveesha",00:14.19
9,North Stars,"Ayaan, Thenuki",00:14.30
10,Metro Flyers,"Senul, Vihangi",00:14.52
`;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && quoted && next === '"') {
      value += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(value);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (value || row.length) {
    row.push(value);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  return rows;
}

function normalizeHeader(header) {
  return header.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumn(headers, aliases) {
  return headers.findIndex((header) => aliases.includes(header));
}

function findHeaderRow(rows) {
  return rows.findIndex((row) => {
    const headers = row.map(normalizeHeader);
    const timeIndex = findColumn(headers, ["time", "time1", "duration", "result", "finishtime"]);
    const teamNameIndex = findColumn(headers, ["teamname", "team", "name", "participant", "competitor", "player"]);

    return timeIndex >= 0 && teamNameIndex >= 0;
  });
}

function findTimeColumns(headers) {
  const attemptIndexes = ["time1", "time2", "time3"]
    .map((alias) => findColumn(headers, [alias]))
    .filter((index) => index >= 0);

  if (attemptIndexes.length > 0) {
    return attemptIndexes;
  }

  const legacyTimeIndex = findColumn(headers, ["time", "duration", "result", "finishtime"]);
  return legacyTimeIndex >= 0 ? [legacyTimeIndex] : [];
}

function withCacheBuster(url) {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}_=${Date.now()}`;
}

function parseTimeToMs(rawTime) {
  const text = String(rawTime ?? "").trim();
  if (!text) return null;

  const colonParts = text.split(":").map((part) => part.trim());
  const numericParts = colonParts.map(Number);
  if (numericParts.some((part) => Number.isNaN(part))) return null;

  if (colonParts.length === 1) {
    return Math.round(numericParts[0] * 1000);
  }

  if (colonParts.length === 2) {
    const [minutes, seconds] = numericParts;
    return Math.round((minutes * 60 + seconds) * 1000);
  }

  if (colonParts.length === 3) {
    const [hours, minutes, seconds] = numericParts;
    return Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
  }

  return null;
}

function formatTime(ms) {
  const totalSeconds = ms / 1000;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const secondsText = seconds.toFixed(2).padStart(5, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${secondsText}`;
  }

  return `${minutes}:${secondsText}`;
}

function formatTeamLabel(teamNo) {
  const text = String(teamNo || "").trim();
  if (!text) return "";

  const numericTeamNo = Number(text);
  if (Number.isInteger(numericTeamNo) && numericTeamNo >= 0) {
    return `Team ${String(numericTeamNo).padStart(2, "0")}`;
  }

  return `Team ${text}`;
}

function csvToLeaderboard(csv) {
  const rows = parseCsv(csv);
  const headerRowIndex = findHeaderRow(rows);
  const headers = rows[headerRowIndex]?.map(normalizeHeader) ?? [];
  const teamNoIndex = findColumn(headers, ["teamno", "teamnumber", "teamid", "no", "number"]);
  const teamNameIndex = findColumn(headers, ["teamname", "team", "name", "participant", "competitor", "player"]);
  const timeIndexes = findTimeColumns(headers);

  if (headerRowIndex === -1 || teamNameIndex === -1 || timeIndexes.length === 0) {
    throw new Error("Spreadsheet must include Team Name and Time 1, Time 2, or Time 3 columns.");
  }

  return rows
    .slice(headerRowIndex + 1)
    .map((row, index) => {
      const attempts = timeIndexes
        .map((timeIndex) => ({
          rawTime: String(row[timeIndex] || "").trim(),
          timeMs: parseTimeToMs(row[timeIndex])
        }))
        .filter((attempt) => attempt.timeMs !== null)
        .sort((a, b) => a.timeMs - b.timeMs);

      const bestAttempt = attempts[0];
      if (!bestAttempt) return null;

      const teamName = String(row[teamNameIndex] || "Unnamed Team").trim();
      const teamNo = teamNoIndex >= 0 ? String(row[teamNoIndex] || "").trim() : "";

      return {
        id: `${teamName}-${teamNo || index}`,
        name: teamName,
        teamNo,
        teamLabel: formatTeamLabel(teamNo),
        teamName,
        rawTime: bestAttempt.rawTime,
        time: formatTime(bestAttempt.timeMs),
        timeMs: bestAttempt.timeMs
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.timeMs - b.timeMs)
    .slice(0, 10)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export default async function handler(request, response) {
  try {
    const csvUrl = process.env.SHEET_CSV_URL || DEFAULT_CSV_URL;
    let csv = SAMPLE_CSV;
    let configured = false;

    if (csvUrl) {
      const sheetResponse = await fetch(withCacheBuster(csvUrl), {
        headers: {
          "User-Agent": "event-leaderboard/1.0"
        },
        cache: "no-store"
      });

      if (!sheetResponse.ok) {
        throw new Error(`Spreadsheet returned ${sheetResponse.status}`);
      }

      csv = await sheetResponse.text();
      configured = true;
    }

    response.status(200).json({
      configured,
      updatedAt: new Date().toISOString(),
      entries: csvToLeaderboard(csv)
    });
  } catch (error) {
    response.status(500).json({
      error: error.message || "Unable to load leaderboard."
    });
  }
}

export { csvToLeaderboard, parseTimeToMs, parseCsv };

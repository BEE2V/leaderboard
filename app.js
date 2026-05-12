const REFRESH_MS = 5000;

const podium = document.querySelector("#podium");
const rankList = document.querySelector("#rankList");
const statusDot = document.querySelector("#statusDot");
const statusText = document.querySelector("#statusText");
const updatedAt = document.querySelector("#updatedAt");

function medalLabel(rank) {
  if (rank === 1) return "1st";
  if (rank === 2) return "2nd";
  if (rank === 3) return "3rd";
  return `${rank}th`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderPodium(entries) {
  const topThree = entries.slice(0, 3);

  if (topThree.length === 0) {
    podium.innerHTML = `<div class="empty-state">No valid times yet.</div>`;
    return;
  }

  podium.innerHTML = topThree
    .map((entry) => {
      const name = escapeHtml(entry.name);
      const teamLabel = escapeHtml(entry.teamLabel || "");
      const time = escapeHtml(entry.time);
      const teamMarkup = teamLabel ? `<div class="podium-team">${teamLabel}</div>` : "";

      return `
        <article class="podium-card rank-${entry.rank}">
          <div>
            <div class="rank-badge">${entry.rank}</div>
            <h2 class="podium-name">${name}</h2>
            ${teamMarkup}
          </div>
          <div class="podium-time">${time}</div>
        </article>
      `;
    })
    .join("");
}

function renderList(entries) {
  const remaining = entries.slice(3);

  if (remaining.length === 0) {
    rankList.innerHTML = `<div class="empty-state">Places 4-10 will appear as more times arrive.</div>`;
    return;
  }

  rankList.innerHTML = remaining
    .map((entry) => {
      const name = escapeHtml(entry.name);
      const teamLabel = escapeHtml(entry.teamLabel || "");
      const time = escapeHtml(entry.time);
      const teamMarkup = teamLabel ? `<div class="row-team">${teamLabel}</div>` : "";

      return `
        <article class="rank-row">
          <div class="row-rank">${medalLabel(entry.rank)}</div>
          <div>
            <div class="row-name">${name}</div>
            ${teamMarkup}
          </div>
          <div class="row-time">${time}</div>
        </article>
      `;
    })
    .join("");
}

function setStatus(message, ready = false) {
  statusText.textContent = message;
  statusDot.classList.toggle("ready", ready);
}

function setUpdatedAt(isoDate) {
  const date = new Date(isoDate);
  updatedAt.textContent = `Updated ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  })}`;
}

async function loadLeaderboard() {
  try {
    const response = await fetch("/api/leaderboard", {
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load leaderboard.");
    }

    renderPodium(data.entries);
    renderList(data.entries);
    setUpdatedAt(data.updatedAt);
    setStatus(data.configured ? "Live" : "Demo data showing", true);
  } catch (error) {
    setStatus(error.message || "Unable to refresh results");
  }
}

loadLeaderboard();
window.setInterval(loadLeaderboard, REFRESH_MS);

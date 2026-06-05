const STORAGE_KEY = "poop-tracker.entries.v1";

const form = document.querySelector("#entryForm");
const entryTime = document.querySelector("#entryTime");
const ease = document.querySelector("#ease");
const easeLabel = document.querySelector("#easeLabel");
const typeHint = document.querySelector("#typeHint");
const timeline = document.querySelector("#timeline");
const emptyState = document.querySelector("#emptyState");
const toast = document.querySelector("#toast");
const monthCalendar = document.querySelector("#monthCalendar");
const yearHeatmap = document.querySelector("#yearHeatmap");
const calendarTitle = document.querySelector("#calendarTitle");
const calendarMeta = document.querySelector("#calendarMeta");
const viewButtons = document.querySelectorAll(".switch-button");

const labels = {
  ease: ["很费劲", "偏费劲", "普通", "顺畅", "非常顺畅"],
  type: {
    1: "偏硬，像小颗粒",
    2: "较硬，成块",
    3: "成形，表面有裂纹",
    4: "成形、容易排出",
    5: "偏软，小块",
    6: "糊状，较散",
    7: "水样"
  }
};

let entries = loadEntries();
let calendarView = "month";

function todayISO() {
  return toISODate(new Date());
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setDefaultTime() {
  const now = new Date();
  entryTime.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function selectedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`).value;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 1800);
}

function formatDate(date) {
  const itemDate = new Date(`${date}T00:00:00`);
  return itemDate.toLocaleDateString("zh-CN", { month: "short", day: "numeric", weekday: "short" });
}

function daysAgo(date) {
  const start = new Date(`${date}T00:00:00`).getTime();
  const now = new Date(`${todayISO()}T00:00:00`).getTime();
  return Math.round((now - start) / 86400000);
}

function renderTimeline() {
  timeline.innerHTML = "";
  const sorted = [...entries].sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  emptyState.style.display = sorted.length ? "none" : "block";

  for (const entry of sorted.slice(0, 40)) {
    const card = document.createElement("article");
    card.className = "entry-card";
    const note = entry.note ? ` · ${entry.note}` : "";
    card.innerHTML = `
      <div class="entry-date">${formatDate(entry.date)}<br>${entry.time}</div>
      <div class="entry-main">
        <strong>${entry.mood} · ${entry.duration} · ${entry.color}</strong>
        <p>${labels.type[entry.type]} · 顺畅度 ${entry.ease}/5${escapeHTML(note)}</p>
      </div>
      <div class="type-badge">T${entry.type}</div>
      <button class="secondary-button delete-entry" type="button" aria-label="删除这条记录" title="删除这条记录" data-id="${entry.id}">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    `;
    timeline.append(card);
  }
}

function renderCalendar() {
  const counts = entryCountsByDate();
  if (calendarView === "month") {
    monthCalendar.style.display = "grid";
    yearHeatmap.style.display = "none";
    renderMonthCalendar(counts);
  } else {
    monthCalendar.style.display = "none";
    yearHeatmap.style.display = "grid";
    renderYearHeatmap(counts);
  }
}

function entryCountsByDate() {
  return entries.reduce((counts, entry) => {
    counts[entry.date] = (counts[entry.date] || 0) + 1;
    return counts;
  }, {});
}

function renderMonthCalendar(counts) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;
  const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const recordedDays = Object.keys(counts).filter((date) => date.startsWith(monthPrefix)).length;

  calendarTitle.textContent = `${year} 年 ${month + 1} 月`;
  calendarMeta.textContent = `${recordedDays} 天有记录`;
  monthCalendar.innerHTML = "";

  const header = document.createElement("div");
  header.className = "calendar-week";
  header.innerHTML = weekdays.map((day) => `<span class="weekday">${day}</span>`).join("");
  monthCalendar.append(header);

  const grid = document.createElement("div");
  grid.className = "calendar-week";
  for (let i = 0; i < startOffset; i += 1) {
    const empty = document.createElement("div");
    empty.className = "day-cell empty";
    grid.append(empty);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = toISODate(new Date(year, month, day));
    const count = counts[date] || 0;
    const cell = document.createElement("div");
    cell.className = `day-cell ${count ? "has-entry" : ""} ${date === todayISO() ? "today" : ""} level-${levelForCount(count)}`;
    cell.title = count ? `${date}：${count} 次记录` : `${date}：无记录`;
    cell.innerHTML = `<span>${day}</span><b>${count ? `${count} 次` : ""}</b>`;
    grid.append(cell);
  }

  monthCalendar.append(grid);
}

function renderYearHeatmap(counts) {
  const now = new Date();
  const year = now.getFullYear();
  const yearPrefix = `${year}-`;
  const recordedDays = Object.keys(counts).filter((date) => date.startsWith(yearPrefix)).length;
  const monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

  calendarTitle.textContent = `${year} 年`;
  calendarMeta.textContent = `${recordedDays} 天有记录`;
  yearHeatmap.innerHTML = "";

  for (let month = 0; month < 12; month += 1) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const row = document.createElement("div");
    row.className = "year-month";
    const grid = document.createElement("div");
    grid.className = "calendar-grid";

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = toISODate(new Date(year, month, day));
      const count = counts[date] || 0;
      const cell = document.createElement("span");
      cell.className = `heat-day level-${levelForCount(count)}`;
      cell.title = count ? `${date}：${count} 次记录` : `${date}：无记录`;
      grid.append(cell);
    }

    row.innerHTML = `<strong>${monthNames[month]}</strong>`;
    row.append(grid);
    yearHeatmap.append(row);
  }
}

function levelForCount(count) {
  if (!count) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderStats() {
  const today = todayISO();
  const weekEntries = entries.filter((entry) => daysAgo(entry.date) <= 6 && daysAgo(entry.date) >= 0);
  const todayEntries = entries.filter((entry) => entry.date === today);
  const avg = weekEntries.length
    ? (weekEntries.reduce((sum, entry) => sum + Number(entry.type), 0) / weekEntries.length).toFixed(1)
    : "-";

  document.querySelector("#todayLabel").textContent = new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  });
  document.querySelector("#weekCount").textContent = weekEntries.length;
  document.querySelector("#todayCount").textContent = todayEntries.length;
  document.querySelector("#avgType").textContent = avg;
  document.querySelector("#commonTime").textContent = commonPeriod(weekEntries);
  document.querySelector("#streakCount").textContent = `${streakDays()} 天`;
  document.querySelector("#insightText").textContent = insightText(weekEntries, todayEntries);
}

function commonPeriod(items) {
  if (!items.length) return "-";
  const counts = { 早晨: 0, 下午: 0, 晚上: 0 };
  for (const item of items) {
    const hour = Number(item.time.slice(0, 2));
    if (hour < 11) counts["早晨"] += 1;
    else if (hour < 18) counts["下午"] += 1;
    else counts["晚上"] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function streakDays() {
  const dates = new Set(entries.map((entry) => entry.date));
  let streak = 0;
  let cursor = new Date(`${todayISO()}T00:00:00`);
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function insightText(weekEntries, todayEntries) {
  if (!entries.length) return "先记录一次，趋势就会开始出现。";
  if (!todayEntries.length) return "今天还没记录。留意喝水、纤维和固定如厕时间。";
  const avgEase = weekEntries.reduce((sum, entry) => sum + Number(entry.ease), 0) / Math.max(weekEntries.length, 1);
  const loose = weekEntries.filter((entry) => Number(entry.type) >= 6).length;
  const hard = weekEntries.filter((entry) => Number(entry.type) <= 2).length;
  if (loose >= 3) return "这周偏稀的记录较多，可以观察饮食、压力和肠胃反应。";
  if (hard >= 3) return "这周偏硬的记录较多，可以留意饮水量、蔬果和久坐情况。";
  if (avgEase >= 4) return "这周整体挺顺，继续保持稳定饮水和作息。";
  return "记录已经有节奏了，再积累几天会更容易看出规律。";
}

function resetForm() {
  form.reset();
  setDefaultTime();
  ease.value = 4;
  updateHints();
}

function updateHints() {
  easeLabel.textContent = labels.ease[Number(ease.value) - 1];
  typeHint.textContent = labels.type[selectedValue("type")];
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const entry = {
    id: crypto.randomUUID(),
    date: todayISO(),
    time: entryTime.value,
    type: selectedValue("type"),
    ease: ease.value,
    color: selectedValue("color"),
    duration: document.querySelector("#duration").value,
    mood: document.querySelector("#mood").value,
    note: document.querySelector("#note").value.trim()
  };
  entries.push(entry);
  saveEntries();
  render();
  resetForm();
  showToast("已保存今天的记录");
});

document.querySelector("#resetForm").addEventListener("click", resetForm);
ease.addEventListener("input", updateHints);
document.querySelector("#typeGroup").addEventListener("change", updateHints);

for (const button of viewButtons) {
  button.addEventListener("click", () => {
    calendarView = button.dataset.view;
    viewButtons.forEach((item) => item.classList.toggle("active", item === button));
    renderCalendar();
  });
}

timeline.addEventListener("click", (event) => {
  const button = event.target.closest(".delete-entry");
  if (!button) return;
  entries = entries.filter((entry) => entry.id !== button.dataset.id);
  saveEntries();
  render();
  showToast("已删除记录");
});

document.querySelector("#clearData").addEventListener("click", () => {
  if (!entries.length) return;
  if (!confirm("确定清空所有本地记录吗？")) return;
  entries = [];
  saveEntries();
  render();
  showToast("已清空记录");
});

document.querySelector("#exportData").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `poop-tracker-${todayISO()}.json`;
  link.click();
  URL.revokeObjectURL(url);
});

function render() {
  renderStats();
  renderCalendar();
  renderTimeline();
}

setDefaultTime();
updateHints();
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The app still works without offline caching.
    });
  });
}


const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

let allItems = [];
let today = "";

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

// Update dashboard cards
function updateSummary(items) {
  document.getElementById("overdue-count").textContent =
    items.filter(i => i.status !== "done" && i.due < today).length;

  document.getElementById("urgent-count").textContent =
    items.filter(i => i.priority === "urgent" && i.status !== "done").length;

  document.getElementById("progress-count").textContent =
    items.filter(i => i.status === "in_progress").length;

  document.getElementById("completed-count").textContent =
    items.filter(i => i.status === "done").length;
}

// Display work items

function renderRow(item) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;

  return `
    <tr class="${done ? "is-done" : ""} ${overdue ? "is-overdue-row" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>

      <td class="title">${escapeHtml(item.title)}</td>

      <td class="client">${escapeHtml(item.client)}</td>

      <td class="brand-cell">${escapeHtml(item.brand)}</td>

      <td class="type">${escapeHtml(item.type)}</td>

      <td>
        <span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">
          ${escapeHtml(STATUS_LABELS[item.status] || item.status)}
        </span>
      </td>

      <td>
        <span class="priority ${escapeHtml(item.priority)}">
          ${escapeHtml(item.priority)}
        </span>
      </td>

      <td class="owners">
        ${(item.owners || []).map(escapeHtml).join(" · ")}
      </td>

      <td class="due ${overdue ? "is-overdue" : ""}">
        ${formatDue(item.due)}
      </td>
    </tr>
  `;
}

// Apply search and filters
function applyFilters() {
  const search = document
    .getElementById("search-input")
    .value.toLowerCase()
    .trim();

  const client = document.getElementById("client-filter").value;
  const status = document.getElementById("status-filter").value;
  const priority = document.getElementById("priority-filter").value;

  const filteredItems = allItems.filter(item => {

    const matchesSearch = [
      item.id,
      item.title,
      item.client,
      item.brand,
      item.type,
      ...(item.owners || [])
    ].some(value =>
      String(value).toLowerCase().includes(search)
    );

    const matchesClient = !client || item.client === client;
    const matchesStatus = !status || item.status === status;
    const matchesPriority = !priority || item.priority === priority;

    return matchesSearch &&
           matchesClient &&
           matchesStatus &&
           matchesPriority;
  });

  const rows = document.getElementById("rows");

  rows.innerHTML = filteredItems.length
  ? filteredItems.map(renderRow).join("")
  : `<tr>
      <td colspan="9" class="empty-state">
        <div class="empty-state-content">
          <div class="empty-state-icon">⌕</div>
          <h3>No work items found</h3>
          <p>We couldn't find any jobs matching your search or filters.</p>
          <button class="empty-clear-btn" id="empty-clear-btn" type="button">
            Clear all filters
          </button>
        </div>
      </td>
    </tr>`;

const emptyClearButton = document.getElementById("empty-clear-btn");
if (emptyClearButton) {
  emptyClearButton.addEventListener("click", clearAllFilters);
}
updateSummary(allItems);
}

// Initialize application
async function main() {
  try {
    const response = await fetch("data/work-items.json");

    if (!response.ok) {
      throw new Error("Could not load work items.");
    }

    const data = await response.json();

    today = data.today;
    allItems = data.items;

    const clients = [...new Set(allItems.map(item => item.client))];

    document.getElementById("subtitle").textContent =
      `${allItems.length} items across ${clients.length} clients`;

    // Populate client dropdown
    const clientFilter = document.getElementById("client-filter");

    clients.forEach(client => {
      const option = document.createElement("option");
      option.value = client;
      option.textContent = client;
      clientFilter.appendChild(option);
    });

    // Populate sidebar
    document.getElementById("client-links").innerHTML =
      clients.map(client =>
        `<a class="nav-link" href="#">${escapeHtml(client)}</a>`
      ).join("");

    // Listen for filter changes
    document.getElementById("search-input")
      .addEventListener("input", applyFilters);

    clientFilter.addEventListener("change", applyFilters);

    document.getElementById("status-filter")
      .addEventListener("change", applyFilters);

    document.getElementById("priority-filter")
      .addEventListener("change", applyFilters);

    // Clear all filters
    // Clear all filters
function clearAllFilters() {
  document.getElementById("search-input").value = "";
  clientFilter.value = "";
  document.getElementById("status-filter").value = "";
  document.getElementById("priority-filter").value = "";

  applyFilters();
}
window.clearAllFilters = clearAllFilters;
document.getElementById("clear-filters")
  .addEventListener("click", clearAllFilters);
applyFilters();
    
  } catch (error) {
    console.error(error);
    document.getElementById("rows").innerHTML =
      `<tr><td colspan="9">Unable to load data. Check your server.</td></tr>`;
  }
}

main();

const themeButton = document.getElementById("theme-toggle");
const savedTheme = localStorage.getItem("workspace-theme");

function updateThemeButton() {
  const isDark = document.body.classList.contains("dark-theme");

  themeButton.innerHTML = isDark
    ? '<span class="theme-icon">☀</span><span class="theme-text">Light Mode</span>'
    : '<span class="theme-icon">☾</span><span class="theme-text">Dark Mode</span>';

  themeButton.setAttribute(
    "aria-label",
    isDark ? "Switch to light theme" : "Switch to dark theme"
  );
}

if (savedTheme === "dark") {
  document.body.classList.add("dark-theme");
}

updateThemeButton();

themeButton.addEventListener("click", () => {
  document.body.classList.toggle("dark-theme");

  const isDark = document.body.classList.contains("dark-theme");

  localStorage.setItem("workspace-theme", isDark ? "dark" : "light");

  updateThemeButton();
});
const collapsedColumns = new Set();
let activeTooltipBtn = null;
let activeTooltipStatus = null;
let activeSelectTooltip = false;

const allColumnStatuses = [
  "pending",
  "in-progress",
  "in-review",
  "blocked",
  "paused",
  "done",
  "cancelled",
];

const columnLabels = {
  pending: "Pendiente",
  "in-progress": "En progreso",
  "in-review": "En revisión",
  blocked: "Bloqueado",
  paused: "En pausa",
  done: "Completado",
  cancelled: "Cancelado",
};

function getToggleBtn() {
  return document.querySelector(".toggle-all-columns-btn");
}

function getSelectBtn() {
  return document.querySelector(".select-columns-btn");
}

function updateToggleBtnText() {
  const btn = getToggleBtn();
  if (!btn) return;

  const allCollapsed = allColumnStatuses.every((s) => isCollapsed(s));
  const label = allCollapsed ? "Expandir todo" : "Minimizar todo";
  btn.querySelector("span").textContent = label;
  btn.setAttribute("aria-label", label);
}

function toggleAllColumns() {
  const allCollapsed = allColumnStatuses.every((s) => isCollapsed(s));

  allColumnStatuses.forEach((statusKey) => {
    const container = getColumnContainer(statusKey);
    if (!container) return;

    if (allCollapsed) {
      collapsedColumns.delete(statusKey);
      container.classList.remove("collapsed");
    } else {
      collapsedColumns.add(statusKey);
      container.classList.add("collapsed");
    }
  });

  closeColumnTooltips();
  closeSelectColumnsTooltip();
  updateToggleBtnText();
}

function getColumnContainer(statusKey) {
  return document.querySelector(`.column-container[data-status="${statusKey}"]`);
}

function isCollapsed(statusKey) {
  return collapsedColumns.has(statusKey);
}

function toggleColumnCollapse(statusKey) {
  const container = getColumnContainer(statusKey);
  if (!container) return;

  if (isCollapsed(statusKey)) {
    collapsedColumns.delete(statusKey);
    container.classList.remove("collapsed");
  } else {
    collapsedColumns.add(statusKey);
    container.classList.add("collapsed");
  }

  updateToggleBtnText();
}

function renderColumnTooltip(statusKey) {
  const collapsed = isCollapsed(statusKey);
  const action = collapsed ? "expand-column" : "collapse-column";
  const icon = collapsed ? "fa-solid fa-expand" : "fa-solid fa-compress";
  const label = collapsed ? "Expandir columna" : "Minimizar columna";

  return `
    <div class="column-options-tooltip" hidden>
      <button type="button" class="column-tooltip-action" data-action="${action}" data-status="${statusKey}">
        <i class="${icon}"></i>
        <span>${label}</span>
      </button>
    </div>
  `;
}

function renderSelectColumnsTooltip() {
  const items = allColumnStatuses
    .map(
      (statusKey) => `
      <div class="select-columns-item">
        <input type="checkbox" class="select-columns-checkbox" data-status="${statusKey}" />
        <span class="select-columns-item__label">${columnLabels[statusKey]}</span>
        <span class="select-columns-item__count">${getTaskCount(statusKey)}</span>
      </div>`
    )
    .join("");

  return `
    <div class="select-columns-tooltip" hidden>
      <div class="select-columns-tooltip__header">
        <span class="select-columns-tooltip__title">Seleccionar columnas</span>
        <div class="select-columns-tooltip__actions">
          <button type="button" class="select-columns-tooltip__action" data-select-action="select-none">Ninguno</button>
          <button type="button" class="select-columns-tooltip__action" data-select-action="select-all">Todos</button>
        </div>
      </div>
      <div class="select-columns-tooltip__list">
        ${items}
      </div>
      <div class="select-columns-tooltip__header" style="border-top: 1px solid #f1f5f9; border-bottom: none;">
        <div class="select-columns-tooltip__actions" style="justify-content: flex-end;">
          <button type="button" class="select-columns-tooltip__action" data-select-action="apply-collapse" style="background: var(--primary-blue); color: #fff; border-color: var(--primary-blue);">Minimizar seleccionadas</button>
          <button type="button" class="select-columns-tooltip__action" data-select-action="apply-expand" style="background: var(--primary-blue); color: #fff; border-color: var(--primary-blue);">Expandir seleccionadas</button>
        </div>
      </div>
    </div>
  `;
}

function getTaskCount(statusKey) {
  return typeof taskManager !== "undefined"
    ? taskManager.getTasksWithStatus(statusKey).length
    : 0;
}

function positionTooltip(tooltip, btn) {
  const rect = btn.getBoundingClientRect();
  tooltip.style.position = "fixed";
  tooltip.style.left = `${rect.right + 8}px`;
  tooltip.style.top = `${rect.top}px`;
  tooltip.style.zIndex = "1000";
}

function attachColumnTooltip(btn, statusKey) {
  const existing = document.querySelector(".column-options-tooltip");
  if (existing) existing.remove();

  document.body.insertAdjacentHTML("beforeend", renderColumnTooltip(statusKey));
  const tooltip = document.querySelector(".column-options-tooltip");
  if (tooltip) {
    positionTooltip(tooltip, btn);
    tooltip.hidden = false;
  }

  activeTooltipBtn = btn;
  activeTooltipStatus = statusKey;
}

function openSelectColumnsTooltip(btn) {
  const existing = document.querySelector(".select-columns-tooltip");
  if (existing) {
    existing.remove();
    activeSelectTooltip = false;
    return;
  }

  document.body.insertAdjacentHTML("beforeend", renderSelectColumnsTooltip());
  const tooltip = document.querySelector(".select-columns-tooltip");
  if (tooltip) {
    positionTooltip(tooltip, btn);
    tooltip.hidden = false;
  }

  activeSelectTooltip = true;
}

function closeSelectColumnsTooltip() {
  const tooltip = document.querySelector(".select-columns-tooltip");
  if (tooltip) tooltip.remove();
  activeSelectTooltip = false;
}

function closeColumnTooltips() {
  document.querySelectorAll(".column-options-tooltip").forEach((t) => {
    t.hidden = true;
  });
  activeTooltipBtn = null;
  activeTooltipStatus = null;
}

function repositionActiveTooltip() {
  if (activeTooltipBtn && activeTooltipStatus) {
    const tooltip = document.querySelector(".column-options-tooltip");
    if (tooltip && !tooltip.hidden) {
      positionTooltip(tooltip, activeTooltipBtn);
    }
  }

  if (activeSelectTooltip) {
    const btn = getSelectBtn();
    const tooltip = document.querySelector(".select-columns-tooltip");
    if (btn && tooltip && !tooltip.hidden) {
      positionTooltip(tooltip, btn);
    }
  }
}

function applySelectedColumns(action) {
  const checkboxes = document.querySelectorAll(".select-columns-checkbox:checked");
  checkboxes.forEach((cb) => {
    const statusKey = cb.dataset.status;
    if (!statusKey) return;

    const container = getColumnContainer(statusKey);
    if (!container) return;

    if (action === "collapse") {
      collapsedColumns.add(statusKey);
      container.classList.add("collapsed");
    } else if (action === "expand") {
      collapsedColumns.delete(statusKey);
      container.classList.remove("collapsed");
    }
  });

  closeSelectColumnsTooltip();
  updateToggleBtnText();
}

document.addEventListener("click", (event) => {
  const toggleAllBtn = event.target.closest(".toggle-all-columns-btn");
  if (toggleAllBtn) {
    event.stopPropagation();
    toggleAllColumns();
    return;
  }

  const selectBtn = event.target.closest(".select-columns-btn");
  if (selectBtn) {
    event.stopPropagation();
    openSelectColumnsTooltip(selectBtn);
    return;
  }

  const colOptions = event.target.closest(".column-options");
  if (colOptions) {
    event.stopPropagation();

    const container = colOptions.closest(".column-container");
    const statusKey = container ? container.dataset.status : null;
    if (!statusKey) return;

    closeSelectColumnsTooltip();

    const isOpen =
      document.querySelector(".column-options-tooltip") &&
      !document.querySelector(".column-options-tooltip").hidden &&
      activeTooltipStatus === statusKey;

    closeColumnTooltips();

    if (!isOpen) {
      attachColumnTooltip(colOptions, statusKey);
    }
    return;
  }

  const selectAction = event.target.closest("[data-select-action]");
  if (selectAction) {
    event.preventDefault();
    event.stopPropagation();

    const action = selectAction.dataset.selectAction;

    if (action === "select-all") {
      document.querySelectorAll(".select-columns-checkbox").forEach((cb) => {
        cb.checked = true;
      });
      return;
    }

    if (action === "select-none") {
      document.querySelectorAll(".select-columns-checkbox").forEach((cb) => {
        cb.checked = false;
      });
      return;
    }

    if (action === "cancel") {
      closeSelectColumnsTooltip();
      return;
    }

    if (action === "apply-collapse" || action === "apply-expand") {
      applySelectedColumns(action === "apply-collapse" ? "collapse" : "expand");
      return;
    }

    return;
  }

  const item = event.target.closest(".select-columns-item");
  if (item) {
    const checkbox = item.querySelector(".select-columns-checkbox");
    if (checkbox) {
      checkbox.checked = !checkbox.checked;
    }
    return;
  }

  const actionBtn = event.target.closest(".column-tooltip-action");
  if (actionBtn) {
    event.preventDefault();
    event.stopPropagation();

    const statusKey = actionBtn.dataset.status;
    if (statusKey) {
      toggleColumnCollapse(statusKey);
    }

    closeColumnTooltips();
    return;
  }

  if (
    !event.target.closest(".column-options-tooltip") &&
    !event.target.closest(".column-options") &&
    !event.target.closest(".select-columns-tooltip") &&
    !event.target.closest(".select-columns-btn")
  ) {
    closeColumnTooltips();
    closeSelectColumnsTooltip();
  }
});

window.addEventListener("scroll", repositionActiveTooltip, true);
window.addEventListener("resize", repositionActiveTooltip);

function renderColumnCountBadges() {
  allColumnStatuses.forEach((statusKey) => {
    const container = getColumnContainer(statusKey);
    if (!container) return;

    const count = getTaskCount(statusKey);

    let badge = container.querySelector(".column-count-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "column-count-badge";
      const header = container.querySelector(".column-header");
      if (header) header.appendChild(badge);
    }

    badge.textContent = count;
    badge.title = count > 0 ? `${count} tarea${count !== 1 ? "s" : ""}` : "";
  });
}

function updateColumnBadges() {
  renderColumnCountBadges();
}

function initColumnBadges() {
  const allExist = allColumnStatuses.every((s) => getColumnContainer(s));
  if (!allExist) return false;

  renderColumnCountBadges();

  if (typeof taskManager !== "undefined" && typeof taskManager.subscribe === "function") {
    taskManager.subscribe(updateColumnBadges);
  }

  return true;
}

if (!initColumnBadges()) {
  const observer = new MutationObserver(() => {
    if (initColumnBadges()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

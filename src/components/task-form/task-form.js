(() => {
  let editingTaskId = null;
  const defaultStatus = "pending";

// Status options
const statusOptions = ["pending", "in-progress", "in-review", "blocked", "paused", "done", "cancelled"];
  const defaultCategory = "";
  const assigneePlaceholderHtml = `
    <span class="assignee-select__placeholder">
      <i class="bi bi-person"></i>
      <span>Selecciona una persona</span>
    </span>
  `;

  const getModalEl = () => document.getElementById("taskFormModal");
  let modalTrigger = null;
  const { validateTaskForm, clearFieldError, clearModalErrors } = window.TaskFormValidation;

  function setStatus(statusKey) {
    const modalEl = getModalEl();
    if (!modalEl) return;

    const item = modalEl.querySelector(`.dropdown-item[data-status="${statusKey}"]`);
    const toggle = modalEl.querySelector("#taskStatusToggle");
    if (!item || !toggle) return;

    toggle.textContent = item.textContent.trim();
    toggle.dataset.status = statusKey;
    clearFieldError(toggle);
  }

  function categoryToggleHtml(categoryKey) {
    const category =
      typeof taskCategories !== "undefined" ? taskCategories[categoryKey] : null;

    if (!category) return "Sin categoría";

    return `
      <span class="category-select__value">
        <span class="category-avatar category-${categoryKey}">
          <i class="${category.icon}"></i>
        </span>
        <span class="category-select__label">${category.label}</span>
      </span>
    `;
  }

  function setCategory(categoryKey) {
    const modalEl = getModalEl();
    if (!modalEl) return;

    const toggle = modalEl.querySelector("#taskCategoryToggle");
    if (!toggle) return;

    toggle.innerHTML = categoryToggleHtml(categoryKey);
    toggle.dataset.category = categoryKey;

    const hint = modalEl.querySelector("#taskCategoryHint");
    if (hint) {
      const category = typeof taskCategories !== "undefined" ? taskCategories[categoryKey] : null;
      hint.textContent = category
        ? category.description
        : "Selecciona una categoría para clasificar la tarea.";
    }
  }

  function setAssignee(userIndex) {
    const modalEl = getModalEl();
    const toggle = modalEl?.querySelector("#assigneeToggle");
    if (!toggle) return;

    const index = Number(userIndex);
    const user = typeof team !== "undefined" ? team[index] : null;

    if (user) {
      toggle.innerHTML = `
        <span class="assignee-select__value">
          <img src="${user.src}" alt="">
          <span>${user.name}</span>
        </span>
      `;
      toggle.dataset.userIndex = String(index);
      clearFieldError(toggle, modalEl.querySelector(".assignee-select"));
    } else {
      toggle.innerHTML = assigneePlaceholderHtml;
      delete toggle.dataset.userIndex;
    }
  }

  function buildAssigneeMenu() {
    const modalEl = getModalEl();
    const menu = modalEl?.querySelector("#assigneeMenu");
    if (!menu || typeof team === "undefined") return;

    menu.innerHTML = `
      <li>
        <button type="button" class="assignee-picker__item assignee-picker__item--clear" data-user-index="-1">
          <span class="assignee-picker__clear-avatar"></span>
          <span>Sin asignar</span>
        </button>
      </li>
      <li><div class="assignee-picker__divider" role="separator"></div></li>
      ${team
        .map(
          (user, index) => `
        <li>
          <button type="button" class="assignee-picker__item" data-user-index="${index}">
            <img src="${user.src}" alt="${user.name}">
            <span>${user.name}</span>
          </button>
        </li>`
        )
        .join("")}
    `;
  }

  function buildCategoryMenu() {
    const modalEl = getModalEl();
    const menu = modalEl?.querySelector("#taskCategoryMenu");
    if (!menu || typeof taskCategories === "undefined") return;

    menu.innerHTML = `
      <li><a class="dropdown-item" href="#" data-category="">Sin categoría</a></li>
      <li><div class="assignee-picker__divider" role="separator"></div></li>
      ${Object.entries(taskCategories)
        .map(
          ([categoryKey, category]) => `
        <li>
          <a class="dropdown-item" href="#" data-category="${categoryKey}">
            <span class="task-category-menu-item">
              ${taskCategoryAvatarTemplate(categoryKey)}
              <span>${category.label}</span>
            </span>
          </a>
        </li>`
        )
        .join("")}
    `;
  }

  function setCommentsPanelVisible(visible) {
    const modalEl = getModalEl();
    if (!modalEl) return;

    const panel = modalEl.querySelector("#taskCommentsPanel");
    const leftColumn = modalEl.querySelector(".create-task-card__left");
    if (!panel || !leftColumn) return;

    panel.classList.toggle("d-none", !visible);
    leftColumn.classList.toggle("col-lg-7", visible);
    leftColumn.classList.toggle("col-lg-12", !visible);
  }

  function openEditTaskModal(task) {
    const modalEl = getModalEl();
    if (!modalEl || !task) return;

    modalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    editingTaskId = task.id;

    const modalTitle = modalEl.querySelector("#taskFormModalLabel");
    if (modalTitle) modalTitle.textContent = "Editar tarea";

    const submitBtn = modalEl.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.textContent = "Guardar";

    const nameInput = modalEl.querySelector("#taskName");
    if (nameInput) nameInput.value = task.title || "";

    const descInput = modalEl.querySelector("#taskDescription");
    if (descInput) descInput.value = task.description || "";

    setStatus(task.status || defaultStatus);
    setCategory(task.category || defaultCategory);

    let userIndex = -1;
    if (task.assignee && typeof team !== "undefined") {
      userIndex = team.findIndex(
        (u) => u.name === task.assignee.name || u.src === task.assignee.src
      );
    }
    setAssignee(userIndex);

    const dueDateInput = modalEl.querySelector("#dueDate");
    if (dueDateInput) {
      dueDateInput.value = task.dueDate || "";
      if (window.jQuery && jQuery.fn.datepicker) {
        jQuery(dueDateInput).datepicker("update", task.dueDate || "");
      }
    }

    setCommentsPanelVisible(true);
    if (typeof window.renderTaskComments === "function") {
      window.renderTaskComments(task);
    }

    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  window.openEditTaskModal = openEditTaskModal;

  document.addEventListener("click", (event) => {
    const addBtn = event.target.closest(".add-task-btn, .add-task-header-btn");
    if (!addBtn) return;

    const modalEl = getModalEl();
    if (!modalEl) return;

    modalTrigger = addBtn;
    editingTaskId = null;

    const modalTitle = modalEl.querySelector("#taskFormModalLabel");
    if (modalTitle) modalTitle.textContent = "Crear tarea";

    const submitBtn = modalEl.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.textContent = "Crear";

    const column = addBtn.closest(".column-container");
    setStatus(column?.dataset.status || defaultStatus);

    setCommentsPanelVisible(false);
    if (typeof window.renderTaskComments === "function") {
      window.renderTaskComments(null);
    }

    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  });

  const bindModalEvents = () => {
    const modalEl = getModalEl();
    if (!modalEl || modalEl.dataset.eventsBound === "true") return false;

    modalEl.dataset.eventsBound = "true";

    modalEl.querySelectorAll(".dropdown-item[data-status]").forEach((item) => {
      item.addEventListener("click", (event) => {
        event.preventDefault();
        setStatus(item.dataset.status);
      });
    });

    // paso 1 - task 3
    const form = modalEl.querySelector("#createTaskForm");
    form?.addEventListener("submit", (event) => {
      event.preventDefault();

      const title = modalEl.querySelector("#taskName")?.value.trim() || "";
      const description = modalEl.querySelector("#taskDescription")?.value.trim() || "";
      const status = modalEl.querySelector("#taskStatusToggle")?.dataset.status || defaultStatus;
      const category = modalEl.querySelector("#taskCategoryToggle")?.dataset.category || null;
      const dueDate = modalEl.querySelector("#dueDate")?.value || null;

      const assigneeIndex = Number(modalEl.querySelector("#assigneeToggle")?.dataset.userIndex);
      const assignee = typeof team !== "undefined" && assigneeIndex >= 0 ? team[assigneeIndex] : null;

      if (!validateTaskForm(title, description, assignee, dueDate, status)) {
        form?.reportValidity();
        return;
      }

      if (editingTaskId) {
        const existingTask = taskManager.getAllTasks().find((t) => String(t.id) === String(editingTaskId));
        const updatedTask = new Task(
          Number(editingTaskId) || editingTaskId,
          title,
          description,
          assignee,
          dueDate,
          status,
          category
        );
        if (existingTask) {
          updatedTask.tags = existingTask.tags || [];
          updatedTask.comments = Array.isArray(existingTask.comments) ? existingTask.comments : [];
        }
        taskManager.updateTask(editingTaskId, updatedTask);

        console.log("Tarea actualizada:", updatedTask.getTask ? updatedTask.getTask() : updatedTask);
      } else {
        const newTask = new Task(null, title, description, assignee, dueDate, status, category);
        taskManager.addTask(newTask);

        console.log("Nueva tarea:", newTask.getTask());
        console.log("Total tareas:", taskManager.getAllTasks().length);
      }

      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
    });



    buildAssigneeMenu();
    buildCategoryMenu();

    const assigneeMenu = modalEl.querySelector("#assigneeMenu");
    assigneeMenu?.addEventListener("click", (event) => {
      const item = event.target.closest(".assignee-picker__item");
      if (!item) return;
      setAssignee(item.dataset.userIndex);
    });

    const categoryMenu = modalEl.querySelector("#taskCategoryMenu");
    categoryMenu?.addEventListener("click", (event) => {
      const item = event.target.closest(".dropdown-item[data-category]");
      if (!item) return;
      event.preventDefault();
      setCategory(item.dataset.category);
    });

    const dueDateInput = modalEl.querySelector("#dueDate");
    if (window.jQuery && jQuery.fn.datepicker && dueDateInput) {
      jQuery(dueDateInput).datepicker({
        format: "dd/mm/yyyy",
        language: "es",
        autoclose: true,
        todayHighlight: true,
      });
    }

    modalEl.querySelector("#taskName")?.addEventListener("input", (e) => clearFieldError(e.target));
    modalEl.querySelector("#taskDescription")?.addEventListener("input", (e) =>
      clearFieldError(e.target, modalEl.querySelector("#taskDescriptionWrapper"))
    );
    modalEl.querySelector("#dueDate")?.addEventListener("input", (e) => clearFieldError(e.target));
    modalEl.querySelector("#dueDate")?.addEventListener("change", (e) => clearFieldError(e.target));
    if (window.jQuery && jQuery.fn.datepicker && dueDateInput) {
      jQuery(dueDateInput).on("changeDate", () => clearFieldError(dueDateInput));
    }

    modalEl.addEventListener("hide.bs.modal", () => {
      if (modalEl.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    });

    modalEl.addEventListener("hidden.bs.modal", () => {
      editingTaskId = null;
      clearModalErrors(modalEl);

      const modalTitle = modalEl.querySelector("#taskFormModalLabel");
      if (modalTitle) modalTitle.textContent = "Crear tarea";

      const submitBtn = modalEl.querySelector("button[type='submit']");
      if (submitBtn) submitBtn.textContent = "Crear";

      form?.reset();
      setStatus(defaultStatus);
      setCategory(defaultCategory);
      setAssignee(-1);
      if (typeof window.renderTaskComments === "function") {
        window.renderTaskComments(null);
      }
      if (window.jQuery && jQuery.fn.datepicker && dueDateInput) {
        jQuery(dueDateInput).datepicker("update", "");
        jQuery(dueDateInput).datepicker("hide");
      }

      if (modalTrigger?.isConnected) {
        modalTrigger.focus();
      }
      modalTrigger = null;
    });

    return true;
  };

  if (!bindModalEvents()) {
    const observer = new MutationObserver(() => {
      if (bindModalEvents()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();

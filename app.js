(() => {
  const CONDITION = "分页-行动型";
  const STORAGE_KEY = "h5_experiment_paged_active_current_session";
  const MATERIAL_PAGES = Array.from({ length: 6 }, (_, index) => ({
    index,
    id: `P${index}`,
    src: `./分页-行动型3-${index}.png`,
    alt: `数字眼疲劳信息图第 ${index + 1} 页`,
  }));

  const T2_TASKS = [
    {
      key: "L1",
      number: 1,
      startButtonId: "C4",
      clickButtonId: "C5",
      text: "L1：请找到材料中说明多种屏幕显示特征可能增加视觉负担的文字段落，并双击对应位置。",
    },
    {
      key: "L2",
      number: 2,
      startButtonId: "C6",
      clickButtonId: "C7",
      text: "L2：请找到材料中关于较长时间连续用屏后，应安排一次较长休息的具体建议，并双击对应文字。",
    },
    {
      key: "L3",
      number: 3,
      startButtonId: "C8",
      clickButtonId: "C9",
      text: "L3：请找到材料中关于调整观看位置时，人与屏幕应保持多远的数值参考，并双击对应标注。",
    },
    {
      key: "L4",
      number: 4,
      startButtonId: "C10",
      clickButtonId: "C11",
      text: "L4：请找到材料中用于判断眼部不适可能仍未缓解、需要进一步了解原因的条件说明，并双击对应文字。",
    },
  ];

  const T2_FIRST_TASK_INTRO =
    "接下来，你将进行第二个实验任务：寻找目标信息位置。请阅读下面第一道定位题目。";

  const T2_ORDER_SEQUENCES = [
    ["L1", "L2", "L4", "L3"],
    ["L2", "L3", "L1", "L4"],
    ["L3", "L4", "L2", "L1"],
    ["L4", "L1", "L3", "L2"],
  ];

  const CSV_FIELDS = [
    "participant_id",
    "condition",
    "T1_reading_time",
    "T2_order_sequence_id",
    "T2_order",
    "T2_1_reading_time",
    "T2_1_click_x",
    "T2_1_click_y",
    "T2_1_click_x_ratio",
    "T2_1_click_y_ratio",
    "T2_1_click_block_id",
    "T2_1_scroll_path",
    "T2_2_reading_time",
    "T2_2_click_x",
    "T2_2_click_y",
    "T2_2_click_x_ratio",
    "T2_2_click_y_ratio",
    "T2_2_click_block_id",
    "T2_2_scroll_path",
    "T2_3_reading_time",
    "T2_3_click_x",
    "T2_3_click_y",
    "T2_3_click_x_ratio",
    "T2_3_click_y_ratio",
    "T2_3_click_block_id",
    "T2_3_scroll_path",
    "T2_4_reading_time",
    "T2_4_click_x",
    "T2_4_click_y",
    "T2_4_click_x_ratio",
    "T2_4_click_y_ratio",
    "T2_4_click_block_id",
    "T2_4_scroll_path",
    "start_time",
    "end_time",
  ];

  const app = document.querySelector("#app");
  let state = loadState() || createEmptyState();
  let activeTask = null;
  let activeTaskLocked = false;
  let pathSampler = null;
  let pagerCleanup = null;

  function createEmptyState() {
    return {
      participant_id: "",
      condition: CONDITION,
      start_time: "",
      end_time: "",
      current_step: "participant",
      current_task_index: null,
      t2_order_sequence_id: "",
      t2_order: [],
      t1: {},
      t2: T2_TASKS.reduce((result, task) => {
        result[task.key] = {};
        return result;
      }, {}),
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function markStep(step, taskIndex = null) {
    state.current_step = step;
    state.current_task_index = taskIndex;
    if (state.participant_id) saveState();
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function roundedMs(value) {
    return Math.max(0, Math.round(value));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function roundRatio(value) {
    return Number(clamp(value, 0, 1).toFixed(6));
  }

  function setScreen(html) {
    stopPathTracking();
    if (pagerCleanup) {
      pagerCleanup();
      pagerCleanup = null;
    }
    app.innerHTML = html;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  function renderParticipantPage() {
    setScreen(`
      <section class="screen">
        <div class="content-panel">
          <p class="copy">请输入您的受试者编号。该编号将用于匹配 H5 实验数据与后续调查问卷数据，请务必填写与调查问卷中一致的编号。</p>
          <div class="field">
            <input class="participant-input" id="participantIdInput" type="text" autocomplete="off" placeholder="请输入受试者编号，例如 P001" />
            <p class="error" id="participantError"></p>
          </div>
          <div class="actions">
            <button class="primary-button" id="C0" type="button">确认并进入实验</button>
          </div>
        </div>
      </section>
    `);

    const input = document.querySelector("#participantIdInput");
    const error = document.querySelector("#participantError");
    if (state.participant_id) input.value = state.participant_id;

    document.querySelector("#C0").addEventListener("click", () => {
      const value = input.value.trim();
      if (!value) {
        error.textContent = "请输入受试者编号";
        input.focus();
        return;
      }

      state = createEmptyState();
      state.participant_id = value;
      state.start_time = nowIso();
      saveState();
      renderHomePage();
    });
  }

  function renderHomePage() {
    markStep("home");
    setScreen(`
      <section class="screen">
        <div class="content-panel">
          <p class="copy">本实验是研究移动端健康信息图阅读形式与内容结构匹配问题。接下来，你会看到一组讲解“数字眼疲劳”的信息图，请你仔细阅读。阅读完成后，你需要完成两个实验任务。

第一个任务：阅读完信息图后，闭卷完成理解题、情境判断题以及材料感知题。

第二个任务：根据定位题，重新回看信息图，找到定位题所指的位置并点击。

阅读时请左滑进入下一页、右滑返回上一页。接下来每一步都会有指引，请跟随指引完成实验。如果你已经准备好，请点击下方按钮开始。</p>
          <div class="actions">
            <button class="primary-button" id="C1" type="button">点击开始</button>
          </div>
        </div>
      </section>
    `);

    document.querySelector("#C1").addEventListener("click", () => {
      state.t1 = {
        start_ts: Date.now(),
        start_time: nowIso(),
        page_index: 0,
      };
      saveState();
      renderT1MaterialPage();
    });
  }

  function renderT1MaterialPage() {
    markStep("t1_material");
    const initialPage = clamp(Number(state.t1.page_index) || 0, 0, MATERIAL_PAGES.length);
    setScreen(`
      <section class="material-screen">
        ${pagerMarkup({ includeEndSlide: true, className: "t1-pager" })}
        ${missingMarkup()}
      </section>
    `);

    wireImageMissingMessage();
    pagerCleanup = wirePager({
      initialPage,
      maxPage: MATERIAL_PAGES.length,
      onPageChange: (pageIndex) => {
        state.t1.page_index = pageIndex;
        saveState();
      },
    });

    document.querySelector("#C2").addEventListener("click", () => {
      const endTs = Date.now();
      state.t1.end_ts = endTs;
      state.t1.end_time = nowIso();
      state.t1.reading_time_ms = roundedMs(endTs - (state.t1.start_ts || endTs));
      saveState();
      renderQuestionnairePromptPage();
    });
  }

  function renderQuestionnairePromptPage() {
    markStep("questionnaire");
    setScreen(`
      <section class="screen">
        <div class="content-panel">
          <p class="copy">你已阅读完这组信息图。请停下对该界面的操作，闭卷完成“调查问卷”中的题目。完成后，再返回该界面进行下一个“定位任务”的操作。</p>
          <div class="actions">
            <button class="primary-button" id="C3" type="button">已完成调查问卷</button>
          </div>
        </div>
      </section>
    `);

    document.querySelector("#C3").addEventListener("click", () => {
      const assignment = getT2OrderAssignment(state.participant_id);
      state.t2_order_sequence_id = assignment.sequenceId;
      state.t2_order = assignment.order;
      saveState();
      renderT2InstructionPage(0);
    });
  }

  function renderT2InstructionPage(index) {
    const task = getT2TaskByOrderIndex(index);
    const intro = index === 0 ? `<p class="copy">${escapeHtml(T2_FIRST_TASK_INTRO)}</p>` : "";
    markStep("t2_instruction", index);
    setScreen(`
      <section class="screen">
        <div class="content-panel">
          ${intro}
          <p class="copy">${escapeHtml(task.text)}</p>
          <p class="copy">理解清楚题目后，请点击下方按钮，开始回看材料。左滑进入下一页，右滑返回上一页；找到目标后双击对应位置。</p>
          <div class="actions">
            <button class="primary-button" id="${task.startButtonId}" type="button">点击开始</button>
          </div>
        </div>
      </section>
    `);

    document.querySelector(`#${task.startButtonId}`).addEventListener("click", () => {
      const startTs = Date.now();
      state.t2[task.key] = {
        start_ts: startTs,
        start_time: nowIso(),
        page_index: 0,
        scroll_path: [],
      };
      saveState();
      renderT2MaterialPage(index);
    });
  }

  function renderT2MaterialPage(index) {
    const task = getT2TaskByOrderIndex(index);
    const taskData = state.t2[task.key] || {};
    const initialPage = clamp(Number(taskData.page_index) || 0, 0, MATERIAL_PAGES.length - 1);
    activeTask = task;
    activeTaskLocked = false;
    markStep("t2_material", index);

    setScreen(`
      <section class="material-screen material-screen--t2">
        <header class="material-header">
          <p class="material-title">${escapeHtml(task.key)}：请回看材料，找到目标位置后双击确认</p>
        </header>
        ${pagerMarkup({ includeEndSlide: false })}
        ${missingMarkup()}
      </section>
    `);

    wireImageMissingMessage();
    pagerCleanup = wirePager({
      initialPage,
      maxPage: MATERIAL_PAGES.length - 1,
      onPageChange: (pageIndex, previousIndex) => {
        taskData.page_index = pageIndex;
        recordPagePoint(task.key, pageIndex > previousIndex ? "next" : "previous", "swipe");
      },
      onImageDoubleTap: (pointer, image, pageIndex) => finishT2Task(pointer, image, pageIndex, index),
    });

    startPathTracking(task.key, initialPage, taskData.scroll_path?.length ? "resume" : "start");
  }

  function renderEndPage() {
    state.end_time = state.end_time || nowIso();
    state.current_step = "end";
    state.current_task_index = null;
    saveState();
    setScreen(`
      <section class="screen">
        <div class="content-panel">
          <h1 class="title">实验结束！感谢您的参与和配合！</h1>
          <div class="actions">
            <button class="primary-button" id="exportData" type="button">导出实验数据</button>
            <button class="secondary-button" id="restartExperiment" type="button">重新开始新受试者</button>
          </div>
          <p class="debug-note">导出文件为 CSV，可用 Excel 打开。重新开始会清空分页行动型版本保存的本次实验数据。</p>
        </div>
      </section>
    `);

    document.querySelector("#exportData").addEventListener("click", exportCsv);
    document.querySelector("#restartExperiment").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = createEmptyState();
      renderParticipantPage();
    });
  }

  function pagerMarkup({ includeEndSlide, className = "" }) {
    const pages = MATERIAL_PAGES.map(
      (page) => `
        <section class="page-slide" data-page-index="${page.index}" aria-label="第 ${page.index + 1} 页，共 6 页">
          <img class="page-image" data-page-index="${page.index}" src="${page.src}" alt="${page.alt}" draggable="false" />
        </section>
      `,
    ).join("");

    const endSlide = includeEndSlide
      ? `
        <section class="page-slide end-reading-slide" data-page-index="6" aria-label="结束阅读">
          <div class="actions">
            <button class="primary-button" id="C2" type="button">结束阅读</button>
          </div>
        </section>
      `
      : "";

    return `<div class="pager ${className}" id="materialPager">${pages}${endSlide}</div>`;
  }

  function missingMarkup() {
    return `<div class="material-missing" id="materialMissing" hidden>未能加载分页实验材料，请确认六张“分页-行动型3”图片均位于当前文件夹。</div>`;
  }

  function wireImageMissingMessage() {
    const missing = document.querySelector("#materialMissing");
    document.querySelectorAll(".page-image").forEach((image) => {
      image.addEventListener("error", () => {
        if (missing) missing.hidden = false;
      });
    });
  }

  function wirePager({ initialPage, maxPage, onPageChange, onImageDoubleTap }) {
    const pager = document.querySelector("#materialPager");
    let currentPage = clamp(initialPage, 0, maxPage);
    let scrollTimer = null;
    let mouseDrag = null;
    let lastTap = null;
    let touchStart = null;

    const settle = () => {
      const width = pager.clientWidth || 1;
      const nextPage = clamp(Math.round(pager.scrollLeft / width), 0, maxPage);
      pager.scrollTo({ left: nextPage * width, behavior: "smooth" });
      if (nextPage !== currentPage) {
        const previousPage = currentPage;
        currentPage = nextPage;
        onPageChange?.(currentPage, previousPage);
      }
    };

    const onScroll = () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(settle, 90);
    };

    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      mouseDrag = { x: event.clientX, scrollLeft: pager.scrollLeft };
      pager.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!mouseDrag || event.pointerType !== "mouse") return;
      pager.scrollLeft = mouseDrag.scrollLeft - (event.clientX - mouseDrag.x);
    };

    const onPointerUp = (event) => {
      if (!mouseDrag || event.pointerType !== "mouse") return;
      mouseDrag = null;
      if (pager.hasPointerCapture(event.pointerId)) pager.releasePointerCapture(event.pointerId);
      settle();
    };

    const onTouchStart = (event) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      touchStart = { x: touch.clientX, y: touch.clientY };
    };

    const onTouchEnd = (event) => {
      if (!onImageDoubleTap || !touchStart) return;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const moved = Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y);
      touchStart = null;
      if (moved > 24 || !event.target.classList.contains("page-image")) {
        lastTap = null;
        return;
      }

      const tap = { time: Date.now(), x: touch.clientX, y: touch.clientY, target: event.target };
      if (
        lastTap &&
        tap.target === lastTap.target &&
        tap.time - lastTap.time <= 360 &&
        Math.abs(tap.x - lastTap.x) <= 32 &&
        Math.abs(tap.y - lastTap.y) <= 32
      ) {
        event.preventDefault();
        onImageDoubleTap(touch, event.target, Number(event.target.dataset.pageIndex));
        lastTap = null;
      } else {
        lastTap = tap;
      }
    };

    const onDoubleClick = (event) => {
      if (!onImageDoubleTap || !event.target.classList.contains("page-image")) return;
      event.preventDefault();
      onImageDoubleTap(event, event.target, Number(event.target.dataset.pageIndex));
    };

    const onResize = () => {
      pager.scrollLeft = currentPage * pager.clientWidth;
    };

    pager.addEventListener("scroll", onScroll, { passive: true });
    pager.addEventListener("pointerdown", onPointerDown);
    pager.addEventListener("pointermove", onPointerMove);
    pager.addEventListener("pointerup", onPointerUp);
    pager.addEventListener("pointercancel", onPointerUp);
    pager.addEventListener("touchstart", onTouchStart, { passive: true });
    pager.addEventListener("touchend", onTouchEnd, { passive: false });
    pager.addEventListener("dblclick", onDoubleClick);
    window.addEventListener("resize", onResize);

    requestAnimationFrame(() => {
      pager.scrollLeft = currentPage * pager.clientWidth;
    });

    return () => {
      window.clearTimeout(scrollTimer);
      pager.removeEventListener("scroll", onScroll);
      pager.removeEventListener("pointerdown", onPointerDown);
      pager.removeEventListener("pointermove", onPointerMove);
      pager.removeEventListener("pointerup", onPointerUp);
      pager.removeEventListener("pointercancel", onPointerUp);
      pager.removeEventListener("touchstart", onTouchStart);
      pager.removeEventListener("touchend", onTouchEnd);
      pager.removeEventListener("dblclick", onDoubleClick);
      window.removeEventListener("resize", onResize);
    };
  }

  function startPathTracking(taskKey, pageIndex, source) {
    stopPathTracking();
    recordPagePoint(taskKey, "stay", source, pageIndex);
    pathSampler = window.setInterval(() => {
      const data = state.t2[taskKey];
      recordPagePoint(taskKey, "stay", "sample", data?.page_index ?? 0);
    }, 1000);
  }

  function stopPathTracking() {
    if (pathSampler) window.clearInterval(pathSampler);
    pathSampler = null;
  }

  function recordPagePoint(taskKey, direction, source, forcedPageIndex) {
    const taskData = state.t2[taskKey];
    if (!taskData || !Array.isArray(taskData.scroll_path)) return;
    const pageIndex = clamp(
      Number.isInteger(forcedPageIndex) ? forcedPageIndex : Number(taskData.page_index) || 0,
      0,
      MATERIAL_PAGES.length - 1,
    );
    taskData.page_index = pageIndex;
    taskData.scroll_path.push({
      timestamp: nowIso(),
      elapsed_ms: roundedMs(Date.now() - (taskData.start_ts || Date.now())),
      page_index: pageIndex,
      page_name: MATERIAL_PAGES[pageIndex].id,
      page_direction: direction,
      viewport_width: Math.round(window.innerWidth),
      viewport_height: Math.round(window.innerHeight),
      source,
    });
    saveState();
  }

  function finishT2Task(pointer, image, pageIndex, orderIndex) {
    if (activeTaskLocked || !activeTask) return;
    activeTaskLocked = true;
    const task = activeTask;
    recordPagePoint(task.key, "stay", "end", pageIndex);
    stopPathTracking();

    const endTs = Date.now();
    const taskData = state.t2[task.key];
    taskData.end_ts = endTs;
    taskData.end_time = nowIso();
    taskData.reading_time_ms = roundedMs(endTs - (taskData.start_ts || endTs));
    taskData.confirm_button_id = task.clickButtonId;
    taskData.click = getClickData(pointer, image, pageIndex);
    saveState();

    const order = ensureT2Order();
    if (orderIndex < order.length - 1) renderT2InstructionPage(orderIndex + 1);
    else renderEndPage();
  }

  function getClickData(pointer, image, pageIndex) {
    const clientX = pointer.clientX;
    const clientY = pointer.clientY;
    const rect = image.getBoundingClientRect();
    const naturalWidth = image.naturalWidth || rect.width;
    const naturalHeight = image.naturalHeight || rect.height;
    const coverScale = Math.max(rect.width / naturalWidth, rect.height / naturalHeight);
    const renderedWidth = naturalWidth * coverScale;
    const renderedHeight = naturalHeight * coverScale;
    const cropOffsetX = (rect.width - renderedWidth) / 2;
    const cropOffsetY = (rect.height - renderedHeight) / 2;
    const imageX = clamp(clientX - rect.left - cropOffsetX, 0, renderedWidth);
    const imageY = clamp(clientY - rect.top - cropOffsetY, 0, renderedHeight);
    const xRatio = renderedWidth ? imageX / renderedWidth : 0;
    const yRatio = renderedHeight ? imageY / renderedHeight : 0;

    return {
      page_x: Math.round(clientX + window.scrollX),
      page_y: Math.round(clientY + window.scrollY),
      image_x: Math.round(imageX),
      image_y: Math.round(imageY),
      page_index: pageIndex,
      x_ratio: roundRatio(xRatio),
      y_ratio: roundRatio(yRatio),
      block_id: findBlockId(pageIndex),
    };
  }

  function findBlockId(pageIndex) {
    if (pageIndex <= 1) return "B01";
    return `B0${pageIndex}`;
  }

  function getT2OrderAssignment(participantId) {
    const id = String(participantId || "").trim();
    const numericSuffix = id.match(/(\d+)$/);
    let sequenceIndex;
    if (numericSuffix) {
      const value = Number(numericSuffix[1]);
      sequenceIndex = ((value - 1) % T2_ORDER_SEQUENCES.length + T2_ORDER_SEQUENCES.length) % T2_ORDER_SEQUENCES.length;
    } else {
      sequenceIndex = hashParticipantId(id) % T2_ORDER_SEQUENCES.length;
    }
    return {
      sequenceId: `S${sequenceIndex + 1}`,
      order: [...T2_ORDER_SEQUENCES[sequenceIndex]],
    };
  }

  function hashParticipantId(participantId) {
    let hash = 0;
    for (let index = 0; index < participantId.length; index += 1) {
      hash = (hash * 31 + participantId.charCodeAt(index)) >>> 0;
    }
    return hash;
  }

  function isValidT2Order(order) {
    const taskKeys = T2_TASKS.map((task) => task.key).sort().join("|");
    return Array.isArray(order) && order.length === T2_TASKS.length && [...order].sort().join("|") === taskKeys;
  }

  function ensureT2Order() {
    if (!isValidT2Order(state.t2_order)) {
      const assignment = getT2OrderAssignment(state.participant_id);
      state.t2_order_sequence_id = assignment.sequenceId;
      state.t2_order = assignment.order;
      saveState();
    }
    return state.t2_order;
  }

  function getT2TaskByOrderIndex(index) {
    const key = ensureT2Order()[index];
    return T2_TASKS.find((task) => task.key === key) || T2_TASKS[index] || T2_TASKS[0];
  }

  function exportCsv() {
    state.end_time = state.end_time || nowIso();
    saveState();
    const row = buildCsvRow();
    const csv = `${CSV_FIELDS.join(",")}\r\n${CSV_FIELDS.map((field) => csvEscape(row[field])).join(",")}\r\n`;
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sanitizeFilename(state.participant_id || "unknown")}_${CONDITION}_实验数据.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function buildCsvRow() {
    const row = {
      participant_id: state.participant_id,
      condition: state.condition,
      T1_reading_time: state.t1.reading_time_ms ?? "",
      T2_order_sequence_id: state.t2_order_sequence_id || "",
      T2_order: isValidT2Order(state.t2_order) ? state.t2_order.join(">") : "",
      start_time: state.start_time,
      end_time: state.end_time,
    };

    T2_TASKS.forEach((task) => {
      const data = state.t2[task.key] || {};
      const click = data.click || {};
      const prefix = `T2_${task.number}`;
      row[`${prefix}_reading_time`] = data.reading_time_ms ?? "";
      row[`${prefix}_click_x`] = click.page_x ?? "";
      row[`${prefix}_click_y`] = click.page_y ?? "";
      row[`${prefix}_click_x_ratio`] = click.x_ratio ?? "";
      row[`${prefix}_click_y_ratio`] = click.y_ratio ?? "";
      row[`${prefix}_click_block_id`] = click.block_id ?? "";
      row[`${prefix}_scroll_path`] = data.scroll_path ? JSON.stringify(data.scroll_path) : "";
    });
    return row;
  }

  function csvEscape(value) {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  }

  function sanitizeFilename(value) {
    return value.replace(/[\\/:*?"<>|]/g, "_");
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function resumeFromState() {
    if (!state.participant_id) return renderParticipantPage();
    if (state.end_time || state.current_step === "end") return renderEndPage();

    const order = ensureT2Order();
    const taskIndex = Number.isInteger(state.current_task_index) ? state.current_task_index : 0;
    switch (state.current_step) {
      case "home":
        renderHomePage();
        break;
      case "t1_material":
        state.t1.start_ts ? renderT1MaterialPage() : renderHomePage();
        break;
      case "questionnaire":
        renderQuestionnairePromptPage();
        break;
      case "t2_instruction":
        renderT2InstructionPage(clamp(taskIndex, 0, order.length - 1));
        break;
      case "t2_material": {
        const safeIndex = clamp(taskIndex, 0, order.length - 1);
        const task = getT2TaskByOrderIndex(safeIndex);
        if (state.t2[task.key]?.start_ts) renderT2MaterialPage(safeIndex);
        else renderT2InstructionPage(safeIndex);
        break;
      }
      default:
        renderHomePage();
    }
  }

  resumeFromState();
})();

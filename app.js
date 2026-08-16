const calendars = [
  { id: "work", label: "Work", color: "#78dd39" },
  { id: "personal", label: "Personal", color: "#61b8ff" },
  { id: "focus", label: "Focus", color: "#f4c44f" },
];

const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const monthYear = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
});
const shortMonthDay = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const storageKey = "chronos-calendar-events";
const filtersKey = "chronos-calendar-filters";

const today = startOfDay(new Date());
let viewDate = startOfDay(new Date());
let selectedDate = startOfDay(new Date());
let activeView = "month";
let customYearStart = today.getFullYear();
let customYearCount = 10;
let events = loadEvents();
let activeCalendars = loadFilters();

const elements = {
  miniMonthTitle: document.querySelector("#miniMonthTitle"),
  miniCalendar: document.querySelector("#miniCalendar"),
  calendarFilters: document.querySelector("#calendarFilters"),
  currentRange: document.querySelector("#currentRange"),
  weekdayHeader: document.querySelector("#weekdayHeader"),
  calendarGrid: document.querySelector("#calendarGrid"),
  selectedDateTitle: document.querySelector("#selectedDateTitle"),
  selectedDateMeta: document.querySelector("#selectedDateMeta"),
  selectedAgenda: document.querySelector("#selectedAgenda"),
  upNextList: document.querySelector("#upNextList"),
  eventDialog: document.querySelector("#eventDialog"),
  eventForm: document.querySelector("#eventForm"),
  eventDialogTitle: document.querySelector("#eventDialogTitle"),
  eventId: document.querySelector("#eventId"),
  eventTitle: document.querySelector("#eventTitle"),
  eventDate: document.querySelector("#eventDate"),
  eventCalendar: document.querySelector("#eventCalendar"),
  eventStart: document.querySelector("#eventStart"),
  eventEnd: document.querySelector("#eventEnd"),
  eventNotes: document.querySelector("#eventNotes"),
  deleteEventButton: document.querySelector("#deleteEventButton"),
  customYearsDialog: document.querySelector("#customYearsDialog"),
  customYearsForm: document.querySelector("#customYearsForm"),
  customStartYear: document.querySelector("#customStartYear"),
  customYearCount: document.querySelector("#customYearCount"),
  sidebar: document.querySelector("#appSidebar"),
  inspector: document.querySelector("#appInspector"),
  drawerBackdrop: document.querySelector("#drawerBackdrop"),
  navigationButton: document.querySelector("#openNavigationButton"),
  agendaButton: document.querySelector("#openAgendaButton"),
  installButton: document.querySelector("#installAppButton"),
  connectionStatus: document.querySelector("#connectionStatus"),
};

let deferredInstallPrompt = null;

document.querySelector("#newEventButton").addEventListener("click", () => openEventDialog());
document.querySelector("#addForSelectedButton").addEventListener("click", () => openEventDialog({ date: selectedDate }));
document.querySelector("#todayButton").addEventListener("click", goToToday);
document.querySelector("#jumpTodayButton").addEventListener("click", goToToday);
document.querySelector("#previousButton").addEventListener("click", () => moveView(-1));
document.querySelector("#nextButton").addEventListener("click", () => moveView(1));
document.querySelector("#closeDialogButton").addEventListener("click", closeDialog);
document.querySelector("#cancelEventButton").addEventListener("click", closeDialog);
document.querySelector("#customYearsButton").addEventListener("click", openCustomYearsDialog);
document.querySelector("#closeCustomYearsButton").addEventListener("click", closeCustomYearsDialog);
document.querySelector("#cancelCustomYearsButton").addEventListener("click", closeCustomYearsDialog);
elements.deleteEventButton.addEventListener("click", deleteOpenEvent);
elements.eventForm.addEventListener("submit", saveEvent);
elements.customYearsForm.addEventListener("submit", applyCustomYears);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && elements.eventDialog.open) closeDialog();
  if (event.key === "Escape" && elements.customYearsDialog.open) closeCustomYearsDialog();
  if (event.key === "Escape") closeDrawers();
});

elements.navigationButton.addEventListener("click", () => toggleDrawer("navigation"));
elements.agendaButton.addEventListener("click", () => toggleDrawer("agenda"));
elements.drawerBackdrop.addEventListener("click", closeDrawers);
elements.installButton.addEventListener("click", installApp);
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
window.addEventListener("storage", (event) => {
  if (event.key === storageKey) events = loadEvents();
  if (event.key === filtersKey) activeCalendars = loadFilters();
  if (event.key === storageKey || event.key === filtersKey) render();
});
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  elements.installButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  elements.installButton.hidden = true;
});

document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.id === "customYearsButton") return;
    setActiveView(button.dataset.view);
  });
});

render();
updateConnectionStatus();

function toggleDrawer(drawer) {
  const openNavigation = drawer === "navigation" && !elements.sidebar.classList.contains("is-open");
  const openAgenda = drawer === "agenda" && !elements.inspector.classList.contains("is-open");
  closeDrawers();
  elements.sidebar.classList.toggle("is-open", openNavigation);
  elements.inspector.classList.toggle("is-open", openAgenda);
  elements.navigationButton.setAttribute("aria-expanded", String(openNavigation));
  elements.agendaButton.setAttribute("aria-expanded", String(openAgenda));
  elements.drawerBackdrop.hidden = !(openNavigation || openAgenda);
  document.body.classList.toggle("has-open-drawer", openNavigation || openAgenda);
}

function closeDrawers() {
  elements.sidebar.classList.remove("is-open");
  elements.inspector.classList.remove("is-open");
  elements.navigationButton.setAttribute("aria-expanded", "false");
  elements.agendaButton.setAttribute("aria-expanded", "false");
  elements.drawerBackdrop.hidden = true;
  document.body.classList.remove("has-open-drawer");
}

async function installApp() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  elements.installButton.hidden = true;
}

function updateConnectionStatus() {
  const offline = !navigator.onLine;
  elements.connectionStatus.textContent = offline ? "Offline — changes stay on this device" : "Ready offline";
  elements.connectionStatus.classList.toggle("is-offline", offline);
}

function render() {
  renderFilters();
  renderEventCalendarOptions();
  renderWeekdayHeader();
  renderMainCalendar();
  renderMiniCalendar();
  renderInspector();
}

function renderWeekdayHeader() {
  elements.weekdayHeader.innerHTML = weekdayNames
    .map((day) => `<div class="weekday-label">${day}</div>`)
    .join("");
}

function renderMainCalendar() {
  if (activeView === "hour") {
    renderHourCalendar();
    return;
  }

  if (activeView === "year" || activeView === "fiveyear" || activeView === "customyears") {
    renderOverviewCalendar();
    return;
  }

  elements.weekdayHeader.classList.remove("is-hidden");
  const dates = getDatesForView();
  elements.calendarGrid.className = `calendar-grid ${activeView}`;
  elements.calendarGrid.innerHTML = dates.map((date) => renderDayCell(date)).join("");

  elements.calendarGrid.querySelectorAll(".day-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      selectDate(cell.dataset.date);
    });
    cell.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      selectDate(cell.dataset.date);
    });
  });

  elements.calendarGrid.querySelectorAll(".event-chip").forEach((chip) => {
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      openEventDialog({ eventId: chip.dataset.eventId });
    });
  });

  elements.currentRange.textContent = getRangeTitle();
}

function renderHourCalendar() {
  const selectedValue = toDateInputValue(selectedDate);
  const dayEvents = visibleEvents()
    .filter((event) => event.date === selectedValue)
    .sort(sortByTime);

  elements.weekdayHeader.classList.add("is-hidden");
  elements.calendarGrid.className = "calendar-grid hour";
  elements.calendarGrid.innerHTML = Array.from({ length: 24 }, (_, hour) => {
    const hourEvents = dayEvents.filter((event) => eventOverlapsHour(event, hour));
    return `
      <section class="hour-row" data-hour="${hour}">
        <button class="hour-label" type="button" data-hour="${hour}" aria-label="Add event at ${formatHour(hour)}">
          ${formatHour(hour)}
        </button>
        <div class="hour-events">
          ${
            hourEvents.length
              ? hourEvents.map(renderEventChip).join("")
              : `<span class="hour-empty">Available</span>`
          }
        </div>
      </section>
    `;
  }).join("");

  elements.calendarGrid.querySelectorAll(".hour-label").forEach((button) => {
    button.addEventListener("click", () => {
      const start = hourToTime(Number(button.dataset.hour));
      openEventDialog({
        date: selectedDate,
        start,
        end: addOneHourTime(start),
      });
    });
  });

  elements.calendarGrid.querySelectorAll(".event-chip").forEach((chip) => {
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      openEventDialog({ eventId: chip.dataset.eventId });
    });
  });

  elements.currentRange.textContent = getRangeTitle();
}

function renderOverviewCalendar() {
  const year = viewDate.getFullYear();
  elements.weekdayHeader.classList.add("is-hidden");
  elements.calendarGrid.className = `calendar-grid ${activeView}`;
  elements.calendarGrid.innerHTML = getOverviewMarkup(year);

  elements.calendarGrid.querySelectorAll(".month-day").forEach((button) => {
    button.addEventListener("click", () => {
      selectDate(button.dataset.date, { keepView: true });
    });
  });

  elements.calendarGrid.querySelectorAll(".year-month-title").forEach((button) => {
    button.addEventListener("click", () => {
      viewDate = parseDate(button.dataset.month);
      selectedDate = startOfDay(viewDate);
      setActiveView("month");
    });
  });

  elements.currentRange.textContent = getRangeTitle();
}

function getOverviewMarkup(year) {
  if (activeView === "year") return renderYearOverview(year);
  if (activeView === "fiveyear") return renderFiveYearOverview(year);
  return renderCustomYearsOverview();
}

function renderYearOverview(year) {
  return Array.from({ length: 12 }, (_, month) => {
    return renderMonthPanel(new Date(year, month, 1), "standard");
  }).join("");
}

function renderFiveYearOverview(year) {
  const startYear = getFiveYearStart(year);
  return renderYearPanels(startYear, 5);
}

function renderCustomYearsOverview() {
  return renderYearPanels(customYearStart, customYearCount);
}

function renderYearPanels(startYear, count) {
  return Array.from({ length: count }, (_, offset) => {
    const panelYear = startYear + offset;
    return renderYearPanel(panelYear);
  }).join("");
}

function renderYearPanel(panelYear) {
  return `
    <section class="year-panel" aria-label="${panelYear} calendar">
      <div class="year-panel-header">
        <h2>${panelYear}</h2>
        <span>${getEventCountForYear(panelYear)} events</span>
      </div>
      <div class="year-panel-months">
        ${Array.from({ length: 12 }, (_, month) => {
          return renderMonthPanel(new Date(panelYear, month, 1), "compact");
        }).join("")}
      </div>
    </section>
  `;
}

function renderMonthPanel(monthDate, density) {
  const dates = getMonthMatrix(monthDate);
  const monthValue = toDateInputValue(startOfMonth(monthDate));
  const classes = ["year-month", density === "compact" ? "is-compact" : ""]
    .filter(Boolean)
    .join(" ");

  return `
    <section class="${classes}" aria-label="${monthYear.format(monthDate)}">
      <button class="year-month-title" type="button" data-month="${monthValue}">
        ${monthDate.toLocaleString(undefined, { month: "short" })}
      </button>
      <div class="month-weekdays">
        ${weekdayNames.map((day) => `<span>${day[0]}</span>`).join("")}
      </div>
      <div class="month-days">
        ${dates.map((date) => renderMonthDay(date, monthDate)).join("")}
      </div>
    </section>
  `;
}

function renderMonthDay(date, monthDate) {
  const dateValue = toDateInputValue(date);
  const dateEvents = visibleEvents().filter((event) => event.date === dateValue);
  const eventCalendars = [...new Set(dateEvents.map((event) => event.calendar))]
    .slice(0, 3)
    .map(getCalendar);
  const classes = [
    "month-day",
    date.getMonth() !== monthDate.getMonth() ? "is-muted" : "",
    isSameDay(date, today) ? "is-today" : "",
    isSameDay(date, selectedDate) ? "is-selected" : "",
    dateEvents.length ? "has-events" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <button class="${classes}" type="button" data-date="${dateValue}" aria-label="${longDate.format(date)}">
      <span>${date.getDate()}</span>
      ${
        eventCalendars.length
          ? `<i>${eventCalendars
              .map((calendar) => `<b style="--dot-color: ${calendar.color}"></b>`)
              .join("")}</i>`
          : ""
      }
    </button>
  `;
}

function renderDayCell(date) {
  const dateEvents = visibleEvents()
    .filter((event) => event.date === toDateInputValue(date))
    .sort(sortByTime);
  const shownEvents = activeView === "month" ? dateEvents.slice(0, 3) : dateEvents;
  const extraCount = dateEvents.length - shownEvents.length;
  const classes = [
    "day-cell",
    activeView === "month" && date.getMonth() !== viewDate.getMonth() ? "is-muted" : "",
    isSameDay(date, today) ? "is-today" : "",
    isSameDay(date, selectedDate) ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <div class="${classes}" role="button" tabindex="0" data-date="${toDateInputValue(date)}">
      <span class="day-topline">
        <span class="day-number">${date.getDate()}</span>
        ${activeView !== "month" ? `<span class="day-name">${longDate.format(date)}</span>` : ""}
      </span>
      <span class="event-stack">
        ${shownEvents.map(renderEventChip).join("")}
        ${extraCount > 0 ? `<span class="more-events">+${extraCount} more</span>` : ""}
      </span>
    </div>
  `;
}

function renderEventChip(event) {
  const calendar = getCalendar(event.calendar);
  return `
    <button class="event-chip" type="button" data-event-id="${event.id}" style="--event-color: ${calendar.color}">
      <strong>${escapeHtml(event.title)}</strong>
      <span>${event.start} - ${event.end}</span>
    </button>
  `;
}

function renderMiniCalendar() {
  const first = startOfMonth(viewDate);
  const miniStart = addDays(first, -first.getDay());
  const dates = Array.from({ length: 42 }, (_, index) => addDays(miniStart, index));
  elements.miniMonthTitle.textContent = monthYear.format(viewDate);

  elements.miniCalendar.innerHTML = [
    ...weekdayNames.map((day) => `<div class="mini-weekday">${day}</div>`),
    ...dates.map((date) => {
      const dateValue = toDateInputValue(date);
      const hasEvents = visibleEvents().some((event) => event.date === dateValue);
      const classes = [
        "mini-day",
        hasEvents ? "has-events" : "",
        isSameDay(date, today) ? "is-today" : "",
        isSameDay(date, selectedDate) ? "is-selected" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<button class="${classes}" type="button" data-date="${dateValue}">${date.getDate()}</button>`;
    }),
  ].join("");

  elements.miniCalendar.querySelectorAll(".mini-day").forEach((button) => {
    button.addEventListener("click", () => {
      selectedDate = parseDate(button.dataset.date);
      viewDate = startOfDay(selectedDate);
      render();
    });
  });
}

function renderInspector() {
  const selectedValue = toDateInputValue(selectedDate);
  const selectedEvents = visibleEvents()
    .filter((event) => event.date === selectedValue)
    .sort(sortByTime);

  elements.selectedDateTitle.textContent = isSameDay(selectedDate, today)
    ? "Today"
    : longDate.format(selectedDate);
  elements.selectedDateMeta.textContent = `${selectedEvents.length} ${selectedEvents.length === 1 ? "event" : "events"}`;

  elements.selectedAgenda.innerHTML = selectedEvents.length
    ? selectedEvents.map(renderAgendaItem).join("")
    : `<p class="empty-state">No events scheduled. Add one when the day needs a little structure.</p>`;

  elements.upNextList.innerHTML = getUpcomingEvents().length
    ? getUpcomingEvents().map(renderTimelineItem).join("")
    : `<p class="empty-state">Nothing upcoming in the active calendars.</p>`;

  elements.selectedAgenda.querySelectorAll("[data-event-id]").forEach(bindOpenEvent);
  elements.upNextList.querySelectorAll("[data-event-id]").forEach(bindOpenEvent);
}

function renderAgendaItem(event) {
  const calendar = getCalendar(event.calendar);
  return `
    <button class="agenda-item" type="button" data-event-id="${event.id}">
      <span class="event-dot" style="--dot-color: ${calendar.color}"></span>
      <span>
        <strong>${escapeHtml(event.title)}</strong>
        <span>${event.start} - ${event.end} - ${calendar.label}</span>
      </span>
    </button>
  `;
}

function renderTimelineItem(event) {
  const calendar = getCalendar(event.calendar);
  return `
    <button class="timeline-item" type="button" data-event-id="${event.id}">
      <span class="event-dot" style="--dot-color: ${calendar.color}"></span>
      <span>
        <strong>${escapeHtml(event.title)}</strong>
        <span>${shortMonthDay.format(parseDate(event.date))} - ${event.start} - ${calendar.label}</span>
      </span>
    </button>
  `;
}

function renderFilters() {
  elements.calendarFilters.innerHTML = calendars
    .map(
      (calendar) => `
        <label class="filter-toggle">
          <input type="checkbox" value="${calendar.id}" ${activeCalendars.has(calendar.id) ? "checked" : ""} />
          <span class="filter-dot" style="--dot-color: ${calendar.color}"></span>
          ${calendar.label}
        </label>
      `,
    )
    .join("");

  elements.calendarFilters.querySelectorAll("input").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) {
        activeCalendars.add(input.value);
      } else {
        activeCalendars.delete(input.value);
      }
      localStorage.setItem(filtersKey, JSON.stringify([...activeCalendars]));
      render();
    });
  });
}

function renderEventCalendarOptions() {
  elements.eventCalendar.innerHTML = calendars
    .map((calendar) => `<option value="${calendar.id}">${calendar.label}</option>`)
    .join("");
}

function openEventDialog(options = {}) {
  const existing = options.eventId ? events.find((event) => event.id === options.eventId) : null;
  const date = options.date || selectedDate;

  elements.eventDialogTitle.textContent = existing ? "Edit event" : "New event";
  elements.eventId.value = existing?.id || "";
  elements.eventTitle.value = existing?.title || "";
  elements.eventDate.value = existing?.date || toDateInputValue(date);
  elements.eventCalendar.value = existing?.calendar || "work";
  elements.eventStart.value = existing?.start || options.start || "09:00";
  elements.eventEnd.value = existing?.end || options.end || "10:00";
  elements.eventNotes.value = existing?.notes || "";
  elements.deleteEventButton.hidden = !existing;
  elements.eventDialog.showModal();
  elements.eventTitle.focus();
}

function closeDialog() {
  elements.eventDialog.close();
}

function openCustomYearsDialog() {
  elements.customStartYear.value = customYearStart;
  elements.customYearCount.value = customYearCount;
  elements.customYearsDialog.showModal();
  elements.customStartYear.focus();
}

function closeCustomYearsDialog() {
  elements.customYearsDialog.close();
}

function applyCustomYears(event) {
  event.preventDefault();
  customYearStart = clamp(Number(elements.customStartYear.value), 1900, 2200);
  customYearCount = clamp(Number(elements.customYearCount.value), 1, 25);
  viewDate = new Date(customYearStart, 0, 1);
  selectedDate = startOfDay(viewDate);
  closeCustomYearsDialog();
  setActiveView("customyears");
}

function saveEvent(event) {
  event.preventDefault();
  const id = elements.eventId.value || crypto.randomUUID();
  const nextEvent = {
    id,
    title: elements.eventTitle.value.trim(),
    date: elements.eventDate.value,
    calendar: elements.eventCalendar.value,
    start: elements.eventStart.value,
    end: elements.eventEnd.value,
    notes: elements.eventNotes.value.trim(),
  };

  if (!nextEvent.title) return;

  events = events.some((item) => item.id === id)
    ? events.map((item) => (item.id === id ? nextEvent : item))
    : [...events, nextEvent];

  selectedDate = parseDate(nextEvent.date);
  viewDate = startOfDay(selectedDate);
  persistEvents();
  closeDialog();
  render();
}

function deleteOpenEvent() {
  const id = elements.eventId.value;
  if (!id) return;
  events = events.filter((event) => event.id !== id);
  persistEvents();
  closeDialog();
  render();
}

function bindOpenEvent(button) {
  button.addEventListener("click", () => openEventDialog({ eventId: button.dataset.eventId }));
}

function setActiveView(view) {
  activeView = view;
  if (["hour", "day", "week", "month"].includes(activeView)) {
    viewDate = startOfDay(selectedDate);
  }
  document.querySelectorAll(".view-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === activeView);
  });
  render();
}

function selectDate(dateValue, options = {}) {
  selectedDate = parseDate(dateValue);
  if (!options.keepView) {
    viewDate = startOfDay(selectedDate);
  }
  render();
}

function moveView(direction) {
  if (activeView === "hour") {
    viewDate = addDays(viewDate, direction);
  } else if (activeView === "month") {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + direction, 1);
  } else if (activeView === "week") {
    viewDate = addDays(viewDate, direction * 7);
  } else if (activeView === "year") {
    viewDate = new Date(viewDate.getFullYear() + direction, 0, 1);
  } else if (activeView === "fiveyear") {
    viewDate = new Date(getFiveYearStart(viewDate.getFullYear()) + direction * 5, 0, 1);
  } else if (activeView === "customyears") {
    customYearStart += direction * customYearCount;
    viewDate = new Date(customYearStart, 0, 1);
  } else {
    viewDate = addDays(viewDate, direction);
  }
  selectedDate = startOfDay(viewDate);
  render();
}

function goToToday() {
  viewDate = startOfDay(new Date());
  selectedDate = startOfDay(new Date());
  render();
}

function getDatesForView() {
  if (activeView === "month") {
    const first = startOfMonth(viewDate);
    const start = addDays(first, -first.getDay());
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }

  if (activeView === "week") {
    const start = addDays(viewDate, -viewDate.getDay());
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }

  return [viewDate];
}

function getRangeTitle() {
  if (activeView === "hour") return `${longDate.format(selectedDate)} - Hourly`;
  if (activeView === "month") return monthYear.format(viewDate);
  if (activeView === "day") return longDate.format(viewDate);
  if (activeView === "year") return `${viewDate.getFullYear()}`;
  if (activeView === "fiveyear") {
    const startYear = getFiveYearStart(viewDate.getFullYear());
    return `${startYear} - ${startYear + 4}`;
  }
  if (activeView === "customyears") return `${customYearStart} - ${customYearStart + customYearCount - 1}`;
  const dates = getDatesForView();
  return `${shortMonthDay.format(dates[0])} - ${shortMonthDay.format(dates[6])}, ${dates[6].getFullYear()}`;
}

function eventOverlapsHour(event, hour) {
  const start = timeToMinutes(event.start);
  const end = timeToMinutes(event.end);
  const hourStart = hour * 60;
  const hourEnd = hourStart + 60;
  return start < hourEnd && end > hourStart;
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function hourToTime(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function addOneHourTime(value) {
  const nextHour = Math.min(23, Number(value.slice(0, 2)) + 1);
  if (nextHour === 23 && value.startsWith("23")) return "23:59";
  return `${String(nextHour).padStart(2, "0")}:00`;
}

function formatHour(hour) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 || 12;
  return `${display}:00 ${suffix}`;
}

function clamp(value, min, max) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function getMonthMatrix(monthDate) {
  const first = startOfMonth(monthDate);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

function getFiveYearStart(year) {
  return year - (year % 5);
}

function getEventCountForYear(year) {
  return visibleEvents().filter((event) => parseDate(event.date).getFullYear() === year).length;
}

function visibleEvents() {
  return events.filter((event) => activeCalendars.has(event.calendar));
}

function getUpcomingEvents() {
  const nowValue = toDateInputValue(today);
  return visibleEvents()
    .filter((event) => event.date >= nowValue)
    .sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`))
    .slice(0, 5);
}

function loadEvents() {
  const stored = localStorage.getItem(storageKey);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      localStorage.removeItem(storageKey);
    }
  }

  return seedEvents();
}

function loadFilters() {
  const stored = localStorage.getItem(filtersKey);
  if (stored) {
    try {
      return new Set(JSON.parse(stored));
    } catch {
      localStorage.removeItem(filtersKey);
    }
  }
  return new Set(calendars.map((calendar) => calendar.id));
}

function persistEvents() {
  localStorage.setItem(storageKey, JSON.stringify(events));
}

function seedEvents() {
  const base = startOfDay(new Date());
  return [
    {
      id: crypto.randomUUID(),
      title: "Chronos planning pass",
      date: toDateInputValue(base),
      calendar: "work",
      start: "09:00",
      end: "09:45",
      notes: "Review calendar priorities and timing.",
    },
    {
      id: crypto.randomUUID(),
      title: "Deep work block",
      date: toDateInputValue(base),
      calendar: "focus",
      start: "11:00",
      end: "13:00",
      notes: "Protected focus time.",
    },
    {
      id: crypto.randomUUID(),
      title: "Team sync",
      date: toDateInputValue(addDays(base, 1)),
      calendar: "work",
      start: "14:30",
      end: "15:00",
      notes: "",
    },
    {
      id: crypto.randomUUID(),
      title: "Evening reset",
      date: toDateInputValue(addDays(base, 2)),
      calendar: "personal",
      start: "18:00",
      end: "18:30",
      notes: "",
    },
  ];
}

function getCalendar(id) {
  return calendars.find((calendar) => calendar.id === id) || calendars[0];
}

function sortByTime(a, b) {
  return a.start.localeCompare(b.start);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date, amount) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return startOfDay(nextDate);
}

function isSameDay(a, b) {
  return toDateInputValue(a) === toDateInputValue(b);
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

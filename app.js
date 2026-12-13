
// ==========================================
// MY CALENDAR - MAIN APPLICATION
// ==========================================

// Shared events array used by calendar.js
let events = [];

let notes = [];
let currentEditingEventId = null;

// ==========================================
// 1. HELPER FUNCTIONS
// ==========================================

function getElement(id) {
    return document.getElementById(id);
}
// ======================================
// LANGUAGE TRANSLATION HELPER
// ======================================

function t(key) {

    const language =
        localStorage.getItem("myCalendarLanguage") || "en";

    return translations[language]?.[key]
        || translations.en[key]
        || key;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
}

function showMessage(message) {
    let messageBox = getElement("appMessage");

    if (!messageBox) {
        messageBox = document.createElement("div");
        messageBox.id = "appMessage";
        messageBox.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #263449;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 9999;
            max-width: 90%;
            text-align: center;
        `;

        document.body.appendChild(messageBox);
    }

    messageBox.textContent = message;
    messageBox.style.display = "block";

    clearTimeout(messageBox.hideTimer);

    messageBox.hideTimer = setTimeout(function () {
        messageBox.style.display = "none";
    }, 3000);
}


function getTodayKey() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function formatDisplayDate(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

// ==========================================
// 2. PAGE NAVIGATION
// ==========================================

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(function (page) {
        page.classList.remove("active-page");
    });

    const selectedPage = getElement(pageName);

    if (selectedPage) {
        selectedPage.classList.add("active-page");
    }

    document.querySelectorAll("[data-page]").forEach(function (link) {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    const sidebar = getElement("sidebar");

    if (sidebar) {
        sidebar.classList.remove("open");
    }

    if (pageName === "events") {
        renderEvents();
    }

    if (pageName === "statistics") {
        updateStatistics();
    }

    if (pageName === "notes") {
        renderNotes();
    }

    if (pageName === "notifications") {
        renderNotifications();
    }
}

function initializeNavigation() {

    document.querySelectorAll("[data-page]").forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            const pageName = link.dataset.page;

            if (pageName) {
                showPage(pageName);

                // Close sidebar after selecting a page
                getElement("sidebar")?.classList.remove("open");
            }
        });
    });

    const menuBtn = getElement("menuBtn");
    const closeSidebar = getElement("closeSidebar");
    const sidebar = getElement("sidebar");

    // Open and Close Sidebar with Menu Button
    if (menuBtn && sidebar) {
        menuBtn.addEventListener("click", function () {
            sidebar.classList.toggle("open");
        });
    }

    // Close Sidebar with Close Button
    if (closeSidebar && sidebar) {
        closeSidebar.addEventListener("click", function () {
            sidebar.classList.remove("open");
        });
    }
}

// ==========================================
// ======================================
// HELP MODAL
// ======================================

function initializeHelpModal() {

    const helpBtn = getElement("helpBtn");
    const helpModal = getElement("helpModal");
    const closeHelpBtn = getElement("closeHelpBtn");

    if (!helpBtn || !helpModal || !closeHelpBtn) {
        return;
    }

    // Open Help Window
    helpBtn.addEventListener("click", function () {
        helpModal.style.display = "flex";
    });

    // Close Help Window
    closeHelpBtn.addEventListener("click", function () {
        helpModal.style.display = "none";
    });

    // Close when clicking outside
    helpModal.addEventListener("click", function (event) {
        if (event.target === helpModal) {
            helpModal.style.display = "none";
        }
    });
}
// ======================================
// OPEN ADD / EDIT EVENT MODAL
// ======================================

function openEventModal(eventData = null) {

    const modal = getElement("eventModal");
    const eventForm = getElement("eventForm");

    if (!modal || !eventForm) {
        console.error("Event modal or form not found.");
        return;
    }

    // Reset form
    eventForm.reset();

    if (eventData) {

        // Edit existing event
        currentEditingEventId = eventData.id;

        getElement("eventTitle").value = eventData.title || "";
        getElement("eventDate").value =
            eventData.date || eventData.event_date || "";

        getElement("eventTime").value =
            eventData.time || eventData.event_time || "";

        getElement("eventDescription").value =
            eventData.description || "";

    } else {

        // Add new event
        currentEditingEventId = null;

        getElement("eventDate").value = getTodayKey();
    }

    // Show modal
    modal.classList.add("active");
}
function closeEventModal() {

    const modal = getElement("eventModal");

    if (modal) {
        modal.classList.remove("active");
    }

    currentEditingEventId = null;
}

async function handleEventSubmit(event) {

    event.preventDefault();

    const title = getElement("eventTitle")?.value.trim();
    const date = getElement("eventDate")?.value;
    const time = getElement("eventTime")?.value;
    const description = getElement("eventDescription")?.value.trim();

    if (!title || !date) {
        showMessage("Please enter an event title and date.");
        return;
    }

    const eventData = {
        title: title,
        date: date,
        time: time || "",
        description: description || ""
    };

    try {

        if (currentEditingEventId !== null) {

            await dbUpdateEvent(currentEditingEventId, eventData);

            showMessage("Event updated successfully.");

        } else {

            await dbAddEvent(eventData);

            showMessage("Event added successfully.");
        }

        await refreshApplicationData();

        closeEventModal();

    } catch (error) {

        console.error("Event Save Error:", error);
        showMessage("Could not save the event.");
    }
}

// ==========================================
// 4. RENDER EVENTS
// ==========================================

function renderEvents() {

    const container = getElement("eventsList");

    if (!container) return;

    container.innerHTML = "";

    if (events.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
         <p>${translations[localStorage.getItem("myCalendarLanguage") || "en"].eventsEmpty}</p>
         <p>${translations[localStorage.getItem("myCalendarLanguage") || "en"].firstEvent}</p>
            </div>
        `;

        return;
    }

    const sortedEvents = [...events].sort(function (a, b) {
        return (a.date || a.event_date).localeCompare(
            b.date || b.event_date
        );
    });

    sortedEvents.forEach(function (event) {

        const card = document.createElement("div");
        card.className = "event-card";

        const eventDate = event.date || event.event_date;
        const eventTime = event.time || event.event_time || "";

        card.innerHTML = `
            <div class="event-card-content">
                <h3>${escapeHTML(event.title)}</h3>

                <p>${escapeHTML(formatDisplayDate(eventDate))}</p>

                <p>${escapeHTML(eventTime)}</p>

                <p>${escapeHTML(event.description || "")}</p>

                <p>${event.completed
    ? translations[localStorage.getItem("myCalendarLanguage") || "en"].completed
    : translations[localStorage.getItem("myCalendarLanguage") || "en"].notCompleted}</p>
            </div>

            <div class="event-card-actions">
                <button type="button" class="complete-event">
                   ${event.completed
    ? translations[localStorage.getItem("myCalendarLanguage") || "en"].undo
    : translations[localStorage.getItem("myCalendarLanguage") || "en"].complete}
                </button>

                <button type="button" class="edit-event">
                    ${translations[localStorage.getItem("myCalendarLanguage") || "en"].edit}
                </button>

                <button type="button" class="delete-event">
                    ${translations[localStorage.getItem("myCalendarLanguage") || "en"].delete}
                </button>
            </div>
        `;

        card.querySelector(".complete-event").addEventListener(
            "click",
            async function () {

                try {

                    await dbCompleteEvent(
                        event.id,
                        !Boolean(event.completed)
                    );

                    await refreshApplicationData();

                    showMessage(translations[localStorage.getItem("myCalendarLanguage") || "en"].eventStatusUpdated);
                } catch (error) {

                    console.error(error);
                    showMessage(translations[localStorage.getItem("myCalendarLanguage") || "en"].eventUpdateFailed);
                }
            }
        );

        card.querySelector(".edit-event").addEventListener(
            "click",
            function () {
                openEventModal(event);
            }
        );

        card.querySelector(".delete-event").addEventListener(
            "click",
            async function () {

                if (!confirm(translations[localStorage.getItem("myCalendarLanguage") || "en"].confirmDeleteEvent)) {
                    return;
                }

                try {

                    await dbDeleteEvent(event.id);

                    await refreshApplicationData();

                 showMessage(translations[localStorage.getItem("myCalendarLanguage") || "en"].eventDeleted);
                } catch (error) {

                    console.error(error);
                    showMessage(translations[localStorage.getItem("myCalendarLanguage") || "en"].eventDeleteFailed);
                }
            }
        );

        container.appendChild(card);
    });
}

// ==========================================
// 5. NOTES
// ==========================================

// ======================================
// SAVE NOTE
// ======================================
async function saveNote() {

    const input = getElement("noteInput");

    if (!input) return;

    const content = input.value.trim();

    if (!content) {
        showMessage(t("pleaseWriteNote"));
        return;
    }

    const firstLine = content.split("\n")[0];

    const note = {
        title: firstLine.substring(0, 60) || t("newNote"),
        content: content
    };

    try {

        await dbAddNote(note);

        input.value = "";

        await refreshApplicationData();

        showMessage(t("noteSaved"));

    } catch (error) {

        console.error("Note Save Error:", error);
        showMessage(t("noteSaveFailed"));
    }
}


// ======================================
// RENDER NOTES
// ======================================
function renderNotes() {

    const container = getElement("notesList");
    const totalNotes = getElement("totalNotes");

    if (totalNotes) {
        totalNotes.textContent = notes.length;
    }

    if (!container) return;

    container.innerHTML = "";

    if (notes.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <p>${t("noNotes")}</p>
            </div>
        `;

        return;
    }

    notes.forEach(function (note) {

        const card = document.createElement("div");
        card.className = "note-card";

        card.innerHTML = `
            <h3>${escapeHTML(note.title)}</h3>

            <p>${escapeHTML(note.content)}</p>

            <small>${escapeHTML(note.created_at || "")}</small>

            <button type="button" class="delete-note">
                ${t("deleteNote")}
            </button>
        `;

        card.querySelector(".delete-note").addEventListener(
            "click",
            async function () {

                if (!confirm(t("confirmDeleteNote"))) return;

                try {

                    await dbDeleteNote(note.id);

                    await refreshApplicationData();

                    showMessage(t("noteDeleted"));

                } catch (error) {

                    console.error(error);
                    showMessage(t("noteDeleteFailed"));
                }
            }
        );

        container.appendChild(card);
    });
}

// ==========================================
// 6. STATISTICS
// ==========================================

function updateStatistics() {

    const total = events.length;

    const completed = events.filter(function (event) {
        return Boolean(event.completed);
    }).length;

    const upcoming = events.filter(function (event) {

        const eventDate = event.date || event.event_date;

        return eventDate >= getTodayKey() && !event.completed;

    }).length;

    if (getElement("totalEvents")) {
        getElement("totalEvents").textContent = total;
    }

    if (getElement("completedEvents")) {
        getElement("completedEvents").textContent = completed;
    }

    if (getElement("upcomingEvents")) {
        getElement("upcomingEvents").textContent = upcoming;
    }
}

// ==========================================
// ==========================================
// 7. NOTIFICATIONS
// ==========================================

function renderNotifications() {

    const container = getElement("notificationsList");

    if (!container) return;

    container.innerHTML = "";

    const today = getTodayKey();

    const upcomingEventsList = events.filter(function (event) {

        const eventDate = event.date || event.event_date;

        return eventDate >= today && !event.completed;

    }).sort(function (a, b) {

        const dateA = a.date || a.event_date;
        const dateB = b.date || b.event_date;

        return dateA.localeCompare(dateB);
    });

    if (upcomingEventsList.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <p>${t("noUpcomingNotifications")}</p>
            </div>
        `;

        return;
    }

    upcomingEventsList.forEach(function (event) {

        const item = document.createElement("div");
        item.className = "notification-item";

        const eventDate = event.date || event.event_date;

        item.innerHTML = `
            <h3>${escapeHTML(event.title)}</h3>
            <p>${escapeHTML(formatDisplayDate(eventDate))}</p>
            <p>${escapeHTML(event.time || event.event_time || "")}</p>
        `;

        container.appendChild(item);
    });
}
// ==========================================
// 8. SEARCH EVENTS
// ==========================================

function initializeSearch() {

    const searchBtn = getElement("searchBtn");
    const searchSection = getElement("searchSection");
    const searchInput = getElement("searchInput");
    const searchSubmit = getElement("searchSubmit");

    if (searchBtn && searchSection) {

        searchBtn.addEventListener("click", function () {

            const isHidden = searchSection.style.display === "none";

            searchSection.style.display = isHidden ? "block" : "none";

            if (isHidden && searchInput) {
                searchInput.focus();
            }
        });
    }

    function performSearch() {

        if (!searchInput) return;

        const keyword = searchInput.value.trim().toLowerCase();

        if (!keyword) {
            showMessage("Enter a word to search.");
            return;
        }

        const results = events.filter(function (event) {

            const searchableText = [
                event.title,
                event.description,
                event.date,
                event.event_date
            ].join(" ").toLowerCase();

            return searchableText.includes(keyword);
        });

        showPage("events");

        const container = getElement("eventsList");

        if (!container) return;

        container.innerHTML = "";

        if (results.length === 0) {

            container.innerHTML = `
                <div class="empty-state">
                    <p>No matching events found.</p>
                </div>
            `;

            return;
        }

        results.forEach(function (event) {

            const card = document.createElement("div");
            card.className = "event-card";

            card.innerHTML = `
                <h3>${escapeHTML(event.title)}</h3>
                <p>${escapeHTML(formatDisplayDate(event.date || event.event_date))}</p>
                <p>${escapeHTML(event.description || "")}</p>
            `;

            container.appendChild(card);
        });
    }

    if (searchSubmit) {
        searchSubmit.addEventListener("click", performSearch);
    }

    if (searchInput) {

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Enter") {
                performSearch();
            }
        });
    }
}

// ==========================================
// 9. THEME SETTINGS
// ==========================================

function initializeTheme() {

    const themeSelect = getElement("themeSelect");

    const savedTheme = localStorage.getItem("myCalendarTheme") || "dark";

    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
    } else {
        document.body.classList.remove("light-theme");
    }

    if (themeSelect) {
        themeSelect.value = savedTheme;
    }
}

function saveSettings() {

    const themeSelect = getElement("themeSelect");
    const languageSelect = getElement("languageSelect");

    const theme = themeSelect ? themeSelect.value : "dark";
    const language = languageSelect ? languageSelect.value : "en";

    document.body.classList.toggle(
        "light-theme",
        theme === "light"
    );

    localStorage.setItem("myCalendarTheme", theme);
    localStorage.setItem("myCalendarLanguage", language);

    showMessage("Settings saved successfully.");
}

// ==========================================
// 10. BACKUP DATABASE
// ==========================================

async function downloadDatabaseBackup() {

    try {

        if (!calendarDB) {
            showMessage("Database is not ready.");
            return;
        }

        const databaseData = calendarDB.export();

        const blob = new Blob(
            [databaseData],
            { type: "application/octet-stream" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "MyCalendar-Backup.sqlite";

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

        showMessage("Database backup downloaded.");

    } catch (error) {

        console.error("Backup Error:", error);
        showMessage("Could not create database backup.");
    }
}

// ==========================================
// 11. RESTORE DATABASE
// ==========================================

async function restoreDatabase() {

    const fileInput = getElement("restoreFile");

    if (!fileInput || !fileInput.files.length) {
        showMessage("Please select a backup file.");
        return;
    }

    if (!confirm("Restore this backup? Current calendar data will be replaced.")) {
        return;
    }

    try {

        const file = fileInput.files[0];

        const buffer = await file.arrayBuffer();

        const restoredDB = new calendarDB.constructor(
            new Uint8Array(buffer)
        );

        // Check that the required tables exist.
        const tables = restoredDB.exec(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table';
        `);

        const tableNames = tables.length
            ? tables[0].values.map(row => row[0])
            : [];

        if (
            !tableNames.includes("events") ||
            !tableNames.includes("notes")
        ) {
            restoredDB.close();

            showMessage("This is not a valid MyCalendar backup.");
            return;
        }

        calendarDB.close();

        calendarDB = restoredDB;

        await saveDatabase();

        await refreshApplicationData();

        fileInput.value = "";

        showMessage("Database restored successfully.");

    } catch (error) {

        console.error("Restore Error:", error);
        showMessage("Could not restore the backup.");
    }
}

// ==========================================
// 12. PROFILE
// ==========================================

function initializeProfile() {

    const profileForm = getElement("profileForm");

    if (!profileForm) return;

    const savedName = localStorage.getItem("myCalendarName") || "";
    const savedEmail = localStorage.getItem("myCalendarEmail") || "";
    const savedAbout = localStorage.getItem("myCalendarAbout") || "";

    if (getElement("fullName")) {
        getElement("fullName").value = savedName;
    }

    if (getElement("emailAddress")) {
        getElement("emailAddress").value = savedEmail;
    }

    if (getElement("aboutMe")) {
        getElement("aboutMe").value = savedAbout;
    }

    if (getElement("profileName")) {
        getElement("profileName").textContent = savedName || "My Profile";
    }

    if (getElement("profileEmail")) {
        getElement("profileEmail").textContent = savedEmail;
    }

    profileForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = getElement("fullName")?.value.trim() || "";
    const email = getElement("emailAddress")?.value.trim() || "";
    const about = getElement("aboutMe")?.value.trim() || "";

    localStorage.setItem("myCalendarName", name);
    localStorage.setItem("myCalendarEmail", email);
    localStorage.setItem("myCalendarAbout", about);

    if (getElement("profileName")) {
        getElement("profileName").textContent = name || "My Profile";
    }

    if (getElement("profileEmail")) {
        getElement("profileEmail").textContent = email;
    }

    // Close Profile Form
profileForm.style.display = "none";

const editProfileBtn = getElement("editProfileBtn");

if (editProfileBtn) {
    editProfileBtn.style.display = "inline-block";
}
    showMessage("Profile saved successfully.");

});;
}

// ==========================================
// 13. REFRESH APPLICATION DATA
// ==========================================

async function refreshApplicationData() {

    events = dbGetEvents();
    notes = dbGetNotes();

    renderCalendar();
    updateSelectedDate();

    renderEvents();
    renderNotes();
    updateStatistics();
    renderNotifications();
}

// ==========================================
// 14. INITIALIZE BUTTONS
// ==========================================

function initializeButtons() {

    const addEventBtn = getElement("addEventBtn");
    const eventsAddBtn = getElement("eventsAddBtn");
    const closeEventModalBtn = getElement("closeEventModal");
    const eventForm = getElement("eventForm");

    const saveNoteBtn = getElement("saveNoteBtn");
    const saveSettingsBtn = getElement("saveSettingsBtn");

    const backupBtn = getElement("backupBtn");
    const restoreBtn = getElement("restoreBtn");

    const todayBtn = getElement("todayBtn");

    if (addEventBtn) {
        addEventBtn.addEventListener("click", function () {
            openEventModal();
        });
    }

    if (eventsAddBtn) {
        eventsAddBtn.addEventListener("click", function () {
            openEventModal();
        });
    }

    if (closeEventModalBtn) {
        closeEventModalBtn.addEventListener("click", closeEventModal);
    }

    if (eventForm) {
        eventForm.addEventListener("submit", handleEventSubmit);
    }

    if (saveNoteBtn) {
        saveNoteBtn.addEventListener("click", saveNote);
    }

    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener("click", saveSettings);
    }

    if (backupBtn) {
        backupBtn.addEventListener("click", downloadDatabaseBackup);
    }

    if (restoreBtn) {
        restoreBtn.addEventListener("click", restoreDatabase);
    }

    if (todayBtn) {
        todayBtn.addEventListener("click", goToToday);
    }

    const gregorianBtn = getElement("gregorianBtn");
    const ethiopianBtn = getElement("ethiopianBtn");

    if (gregorianBtn) {
        gregorianBtn.addEventListener("click", function () {
            switchCalendar("gregorian");
        });
    }

    if (ethiopianBtn) {
        ethiopianBtn.addEventListener("click", function () {
            switchCalendar("ethiopian");
        });
    }
    // Header action buttons

const notificationBtn = getElement("notificationBtn");
const settingsBtn = getElement("settingsBtn");
const helpBtn = getElement("helpBtn");
const profileBtn = getElement("profileBtn");

// Notifications
if (notificationBtn) {
    notificationBtn.addEventListener("click", function () {
        showPage("notifications");
    });
}

// Settings
if (settingsBtn) {
    settingsBtn.addEventListener("click", function () {
        showPage("settings");
    });
}

// Help
if (helpBtn) {
    helpBtn.addEventListener("click", function () {
        showPage("help");
    });
}

// Profile
if (profileBtn) {
    profileBtn.addEventListener("click", function () {
        showPage("profile");
    });
}
}

// ==========================================
// 15. APPLICATION INITIALIZATION
// ==========================================

async function initializeApplication() {

    console.log("Starting MyCalendar application...");

    try {
        
      initializeRestoreFilePicker();
        initializeTheme();

        initializeNavigation();
        initializeHelpModal();
       loadLanguage();
        initializeButtons();

        initializeSearch();

        initializeProfile();

        const databaseReady = await initializeDatabase();

        if (!databaseReady) {

            showMessage(
                "Database initialization failed. Check the browser console."
            );

            return;
        }

        await refreshApplicationData();

        console.log("MyCalendar application initialized successfully.");

        showMessage("MyCalendar is ready!");

    } catch (error) {

        console.error("Application Initialization Error:", error);

        showMessage("MyCalendar could not start correctly.");
    }
}

// ==========================================
// START APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
    initializeApplication();
});
// ======================================
// RESTORE FILE PICKER
// ======================================

function initializeRestoreFilePicker() {

    const fileInput = getElement("restoreFile");
    const fileName = getElement("restoreFileName");

    if (!fileInput || !fileName) return;

    fileInput.addEventListener("change", function () {

        if (this.files.length > 0) {

            fileName.textContent = this.files[0].name;

        } else {

            fileName.textContent = t("noFileChosen");
        }

    });
}
const editProfileBtn = getElement("editProfileBtn");

if (editProfileBtn) {
    editProfileBtn.addEventListener("click", function () {
        profileForm.style.display = "block";
        editProfileBtn.style.display = "none";
    });
}
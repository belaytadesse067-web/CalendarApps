
// ==========================================
// MY CALENDAR - SQLITE DATABASE
// SQL.js + IndexedDB
// ==========================================

let calendarDB = null;

const DB_NAME = "MyCalendarStorage";
const DB_STORE = "database";
const DB_KEY = "mycalendar";

// ==========================================
// 1. OPEN INDEXEDDB
// ==========================================

function openDatabaseStorage() {
    return new Promise((resolve, reject) => {

        if (!window.indexedDB) {
            reject(new Error("Your browser does not support IndexedDB."));
            return;
        }

        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = function (event) {
            const storage = event.target.result;

            if (!storage.objectStoreNames.contains(DB_STORE)) {
                storage.createObjectStore(DB_STORE);
            }
        };

        request.onsuccess = function () {
            resolve(request.result);
        };

        request.onerror = function () {
            reject(request.error);
        };
    });
}

// ==========================================
// 2. SAVE SQLITE DATABASE
// ==========================================

async function saveDatabase() {

    if (!calendarDB) {
        throw new Error("Database is not initialized.");
    }

    const storage = await openDatabaseStorage();

    return new Promise((resolve, reject) => {

        const transaction = storage.transaction(
            DB_STORE,
            "readwrite"
        );

        const store = transaction.objectStore(DB_STORE);

        const databaseData = calendarDB.export();

        store.put(databaseData, DB_KEY);

        transaction.oncomplete = function () {
            storage.close();
            resolve(true);
        };

        transaction.onerror = function () {
            storage.close();
            reject(transaction.error);
        };

        transaction.onabort = function () {
            storage.close();
            reject(transaction.error);
        };
    });
}

// ==========================================
// 3. LOAD SAVED DATABASE
// ==========================================

async function loadSavedDatabase() {

    const storage = await openDatabaseStorage();

    return new Promise((resolve, reject) => {

        const transaction = storage.transaction(
            DB_STORE,
            "readonly"
        );

        const store = transaction.objectStore(DB_STORE);

        const request = store.get(DB_KEY);

        request.onsuccess = function () {

            const result = request.result;

            storage.close();

            if (result) {
                resolve(result);
            } else {
                resolve(null);
            }
        };

        request.onerror = function () {
            storage.close();
            reject(request.error);
        };
    });
}

// ==========================================
// 4. INITIALIZE SQLITE DATABASE
// ==========================================

async function initializeDatabase() {

    try {

        if (typeof initSqlJs !== "function") {
            throw new Error("SQL.js library was not loaded.");
        }

        const SQL = await initSqlJs({
            locateFile: function (file) {
                return "lib/" + file;
            }
        });

        const savedData = await loadSavedDatabase();

        if (savedData) {

            calendarDB = new SQL.Database(
                new Uint8Array(savedData)
            );

            console.log("Saved SQLite database loaded.");

        } else {

            calendarDB = new SQL.Database();

            console.log("New SQLite database created.");
        }

        // EVENTS TABLE
        calendarDB.run(`
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                event_date TEXT NOT NULL,
                event_time TEXT,
                description TEXT,
                completed INTEGER DEFAULT 0
            );
        `);

        // NOTES TABLE
        calendarDB.run(`
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await saveDatabase();

        console.log("MyCalendar SQLite Database is ready!");

        return true;

    } catch (error) {

        console.error("Database Initialization Error:", error);

        return false;
    }
}

// ==========================================
// 5. CHECK DATABASE
// ==========================================

function checkDatabase() {

    if (!calendarDB) {
        throw new Error(
            "Database is not ready. Initialize it first."
        );
    }
}

// ==========================================
// 6. ADD EVENT
// ==========================================

async function dbAddEvent(event) {

    checkDatabase();

    if (!event || !event.title || !event.date) {
        throw new Error("Event title and date are required.");
    }

    const statement = calendarDB.prepare(`
        INSERT INTO events (
            title,
            event_date,
            event_time,
            description,
            completed
        )
        VALUES (?, ?, ?, ?, ?)
    `);

    try {

        statement.run([
            event.title,
            event.date,
            event.time || "",
            event.description || "",
            event.completed ? 1 : 0
        ]);

    } finally {
        statement.free();
    }

    const result = calendarDB.exec(
        "SELECT last_insert_rowid() AS id;"
    );

    const newID = result[0].values[0][0];

    await saveDatabase();

    return newID;
}

// ==========================================
// 7. GET ALL EVENTS
// ==========================================

function dbGetEvents() {

    checkDatabase();

    const result = calendarDB.exec(`
        SELECT
            id,
            title,
            event_date,
            event_time,
            description,
            completed
        FROM events
        ORDER BY event_date ASC, event_time ASC;
    `);

    if (!result.length) {
        return [];
    }

    return result[0].values.map(function (row) {

        return {
            id: row[0],
            title: row[1],
            event_date: row[2],
            event_time: row[3],
            description: row[4],
            completed: row[5],

            // Compatibility with calendar.js
            date: row[2],
            time: row[3]
        };
    });
}

// ==========================================
// 8. UPDATE EVENT
// ==========================================

async function dbUpdateEvent(id, event) {

    checkDatabase();

    const statement = calendarDB.prepare(`
        UPDATE events
        SET
            title = ?,
            event_date = ?,
            event_time = ?,
            description = ?
        WHERE id = ?
    `);

    try {

        statement.run([
            event.title,
            event.date,
            event.time || "",
            event.description || "",
            id
        ]);

    } finally {
        statement.free();
    }

    await saveDatabase();

    return true;
}

// ==========================================
// 9. DELETE EVENT
// ==========================================

async function dbDeleteEvent(id) {

    checkDatabase();

    const statement = calendarDB.prepare(`
        DELETE FROM events WHERE id = ?
    `);

    try {
        statement.run([id]);
    } finally {
        statement.free();
    }

    await saveDatabase();

    return true;
}

// ==========================================
// 10. COMPLETE / UNCOMPLETE EVENT
// ==========================================

async function dbCompleteEvent(id, completed) {

    checkDatabase();

    const statement = calendarDB.prepare(`
        UPDATE events
        SET completed = ?
        WHERE id = ?
    `);

    try {

        statement.run([
            completed ? 1 : 0,
            id
        ]);

    } finally {
        statement.free();
    }

    await saveDatabase();

    return true;
}

// ==========================================
// 11. ADD NOTE
// ==========================================

async function dbAddNote(note) {

    checkDatabase();

    if (!note || !note.title) {
        throw new Error("Note title is required.");
    }

    const statement = calendarDB.prepare(`
        INSERT INTO notes (title, content)
        VALUES (?, ?)
    `);

    try {

        statement.run([
            note.title,
            note.content || ""
        ]);

    } finally {
        statement.free();
    }

    const result = calendarDB.exec(
        "SELECT last_insert_rowid() AS id;"
    );

    const newID = result[0].values[0][0];

    await saveDatabase();

    return newID;
}

// ==========================================
// 12. GET ALL NOTES
// ==========================================

function dbGetNotes() {

    checkDatabase();

    const result = calendarDB.exec(`
        SELECT id, title, content, created_at
        FROM notes
        ORDER BY id DESC;
    `);

    if (!result.length) {
        return [];
    }

    return result[0].values.map(function (row) {

        return {
            id: row[0],
            title: row[1],
            content: row[2],
            created_at: row[3]
        };
    });
}

// ==========================================
// 13. DELETE NOTE
// ==========================================

async function dbDeleteNote(id) {

    checkDatabase();

    const statement = calendarDB.prepare(`
        DELETE FROM notes WHERE id = ?
    `);

    try {
        statement.run([id]);
    } finally {
        statement.free();
    }

    await saveDatabase();

    return true;
}

// ==========================================
// DATABASE READY
// ==========================================

console.log("MyCalendar Database JavaScript loaded.");

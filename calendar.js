
// ==========================================
// MY CALENDAR
// MAIN CALENDAR ENGINE
// ==========================================


// ==========================================
// 1. HTML ELEMENTS
// ==========================================

const calendarDays = document.getElementById("calendarDays");
const monthYear = document.getElementById("monthYear");

const selectedDateText = document.getElementById("selectedDate");
const ethiopianDateText = document.getElementById("ethiopianDate");
const eventCountText = document.getElementById("eventCount");

const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const todayBtn = document.getElementById("todayBtn");

const gregorianBtn = document.getElementById("gregorianBtn");
const ethiopianBtn = document.getElementById("ethiopianBtn");


// ==========================================
// 2. CALENDAR VARIABLES
// ==========================================

let activeCalendar = "gregorian";

let currentDate = new Date();
let selectedDate = new Date();


// ==========================================
// 3. DATE HELPERS
// ==========================================


function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}



function sameDate(date1, date2) {

    return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
    );

}


function createLocalDate(year, month, day) {

    return new Date(year, month, day);

}


// ==========================================
// 4. ETHIOPIAN CALENDAR HELPERS
// ==========================================


function getEthiopianMonthStart(year, month) {

    const gregorianYear = year + 7;

    function isGregorianLeapYear(year) {
        return (
            year % 400 === 0 ||
            (year % 4 === 0 && year % 100 !== 0)
        );
    }

    // September 12 only when the NEXT Gregorian year is leap
    const newYearDay = isGregorianLeapYear(gregorianYear + 1)
        ? 12
        : 11;

    const newYear = new Date(Date.UTC(
        gregorianYear,
        8,
        newYearDay
    ));

    const monthStart = new Date(
        newYear.getTime() + (month - 1) * 30 * 86400000
    );

    return new Date(
        monthStart.getUTCFullYear(),
        monthStart.getUTCMonth(),
        monthStart.getUTCDate()
    );
}



function getEthiopianMonthInfo(date) {

    const ethiopian = gregorianToEthiopian(date);

    return {
        year: ethiopian.year,
        month: ethiopian.month
    };

}


function moveEthiopianMonth(year, month, amount) {

    let total = year * 13 + (month - 1) + amount;

    let newYear = Math.floor(total / 13);
    let newMonth = (total % 13) + 1;

    return {
        year: newYear,
        month: newMonth
    };

}


// ==========================================
// 5. GET MONTH INFORMATION
// ==========================================

function getCalendarMonthInfo() {

    if (activeCalendar === "gregorian") {

        return {
            year: currentDate.getFullYear(),
            month: currentDate.getMonth() + 1,
            startDate: new Date(
                currentDate.getFullYear(),
                currentDate.getMonth(),
                1
            ),
            days: new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                0
            ).getDate()
        };

    }

    const ethiopian = getEthiopianMonthInfo(currentDate);

    const startDate = getEthiopianMonthStart(
        ethiopian.year,
        ethiopian.month
    );

    return {
        year: ethiopian.year,
        month: ethiopian.month,
        startDate: startDate,
        days: getEthiopianMonthDays(
            ethiopian.month,
            ethiopian.year
        )
    };

}


// ==========================================
// 6. DISPLAY MONTH TITLE
// ==========================================

function updateMonthTitle(info) {

    if (activeCalendar === "gregorian") {

        const date = new Date(
            info.year,
            info.month - 1,
            1
        );

        monthYear.textContent = date.toLocaleDateString(
            "en-US",
            {
                month: "long",
                year: "numeric"
            }
        );

    } else {

        monthYear.textContent =
            formatEthiopianMonthYear(
                info.month,
                info.year
            );

    }

}


// ==========================================
// 7. RENDER CALENDAR
// ==========================================

function renderCalendar() {

    if (!calendarDays || !monthYear) {
        return;
    }

    calendarDays.innerHTML = "";

    const info = getCalendarMonthInfo();

    updateMonthTitle(info);

    // Monday is first day of the week

    let firstDay = info.startDate.getDay();

    firstDay = (firstDay + 6) % 7;


    // Previous month's empty days

    for (let i = 0; i < firstDay; i++) {

        const emptyDay = document.createElement("div");

        emptyDay.className = "calendar-day empty-day";

        calendarDays.appendChild(emptyDay);

    }


    // Current month's days

    for (let day = 1; day <= info.days; day++) {

        let dayDate;

        if (activeCalendar === "gregorian") {

            dayDate = new Date(
                info.year,
                info.month - 1,
                day
            );

        } else {

            dayDate = new Date(
                info.startDate.getFullYear(),
                info.startDate.getMonth(),
                info.startDate.getDate() + day - 1
            );

        }

        const dayButton = document.createElement("button");

        dayButton.type = "button";
        dayButton.className = "calendar-day";
        // Make every Monday red
const weekdayIndex = (firstDay + day - 1) % 7;

if (weekdayIndex === 0) {
    dayButton.classList.add("monday");
}

        const dayNumber = document.createElement("span");

        dayNumber.className = "day-number";
        dayNumber.textContent = day;

        dayButton.appendChild(dayNumber);


        // Today's date

        const today = new Date();

        if (sameDate(dayDate, today)) {
            dayButton.classList.add("today");
        }


        // Selected date

        if (sameDate(dayDate, selectedDate)) {
            dayButton.classList.add("selected");
        }


        // Event dots

        const dateString = formatDateKey(dayDate);

        const dayEvents = Array.isArray(events)
            ? events.filter(function(event) {
                return event.date === dateString;
            })
            : [];

        if (dayEvents.length > 0) {

            const dot = document.createElement("span");

            dot.className = "event-dot";

            dayButton.appendChild(dot);

        }


        // Click day

        dayButton.addEventListener("click", function() {

            selectedDate = new Date(dayDate);

            currentDate = new Date(dayDate);

            renderCalendar();

        });


        calendarDays.appendChild(dayButton);

    }


    updateSelectedDate();

}


// ==========================================
// 8. UPDATE SELECTED DATE
// ==========================================

function updateSelectedDate() {

    if (!selectedDate) {
        return;
    }

    if (selectedDateText) {

        selectedDateText.textContent =
            selectedDate.toLocaleDateString(
                "en-US",
                {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                }
            );

    }


    if (
        ethiopianDateText &&
        typeof formatEthiopianDate === "function"
    ) {

        ethiopianDateText.textContent =
            formatEthiopianDate(selectedDate);

    }


    // Count events for selected date

    const selectedDateString = formatDateKey(selectedDate);

    const selectedEvents = Array.isArray(events)
        ? events.filter(function(event) {
            return event.date === selectedDateString;
        })
        : [];

    if (eventCountText) {
        eventCountText.textContent = selectedEvents.length;
    }

}


// ==========================================
// 9. PREVIOUS MONTH
// ==========================================

function goToPreviousMonth() {

    if (activeCalendar === "gregorian") {

        currentDate = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() - 1,
            1
        );

    } else {

        const info = getEthiopianMonthInfo(currentDate);

        const previous = moveEthiopianMonth(
            info.year,
            info.month,
            -1
        );

        currentDate = getEthiopianMonthStart(
            previous.year,
            previous.month
        );

    }

    renderCalendar();

}


// ==========================================
// 10. NEXT MONTH
// ==========================================

function goToNextMonth() {

    if (activeCalendar === "gregorian") {

        currentDate = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() + 1,
            1
        );

    } else {

        const info = getEthiopianMonthInfo(currentDate);

        const next = moveEthiopianMonth(
            info.year,
            info.month,
            1
        );

        currentDate = getEthiopianMonthStart(
            next.year,
            next.month
        );

    }

    renderCalendar();

}


// ==========================================
// 11. GO TO TODAY
// ==========================================


function goToToday() {

    const now = new Date();

    currentDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    selectedDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    renderCalendar();
    updateSelectedDate();

}



// ==========================================
// 12. SWITCH CALENDAR TYPE
// ==========================================

function switchCalendar(type) {

    if (type !== "gregorian" && type !== "ethiopian") {
        return;
    }

    activeCalendar = type;

    if (gregorianBtn) {
        gregorianBtn.classList.toggle(
            "active",
            type === "gregorian"
        );
    }

    if (ethiopianBtn) {
        ethiopianBtn.classList.toggle(
            "active",
            type === "ethiopian"
        );
    }

    renderCalendar();

}


// ==========================================
// 13. BUTTON EVENTS
// ==========================================

if (prevMonthBtn) {
    prevMonthBtn.addEventListener(
        "click",
        goToPreviousMonth
    );
}

if (nextMonthBtn) {
    nextMonthBtn.addEventListener(
        "click",
        goToNextMonth
    );
}

if (todayBtn) {
    todayBtn.addEventListener(
        "click",
        goToToday
    );
}

if (gregorianBtn) {
    gregorianBtn.addEventListener("click", function() {
        switchCalendar("gregorian");
    });
}

if (ethiopianBtn) {
    ethiopianBtn.addEventListener("click", function() {
        switchCalendar("ethiopian");
    });
}


// ==========================================
// 14. INITIALIZE CALENDAR
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    currentDate = new Date();
    selectedDate = new Date();

    renderCalendar();

});


// ==========================================
// END OF CALENDAR ENGINE
// ==========================================


// ==========================================
// MY CALENDAR
// ETHIOPIAN CALENDAR CONVERSION
// ==========================================


// Ethiopian month names

const ETHIOPIAN_MONTHS = [
    "መስከረም",
    "ጥቅምት",
    "ኅዳር",
    "ታኅሣሥ",
    "ጥር",
    "የካቲት",
    "መጋቢት",
    "ሚያዝያ",
    "ግንቦት",
    "ሰኔ",
    "ሐምሌ",
    "ነሐሴ",
    "ጳጉሜን"
];


// ==========================================
// 1. CHECK ETHIOPIAN LEAP YEAR
// ==========================================

function isEthiopianLeapYear(year) {

    return (year + 1) % 4 === 0;

}


// ==========================================
// 2. GET ETHIOPIAN MONTH DAYS
// ==========================================

function getEthiopianMonthDays(month, year) {

    if (month >= 1 && month <= 12) {
        return 30;
    }

    if (month === 13) {
        return isEthiopianLeapYear(year) ? 6 : 5;
    }

    return 0;

}


// ==========================================
// 3. GREGORIAN DATE TO ETHIOPIAN DATE
// ==========================================


function gregorianToEthiopian(date) {

    if (!(date instanceof Date) || isNaN(date.getTime())) {
        throw new Error("Invalid Gregorian date.");
    }

    // Convert Gregorian date to UTC
    const gregorianDate = new Date(Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    ));

    const gregorianYear = gregorianDate.getUTCFullYear();

    // Check Gregorian leap year
    function isGregorianLeapYear(year) {
        return (
            year % 400 === 0 ||
            (year % 4 === 0 && year % 100 !== 0)
        );
    }

    // Ethiopian New Year
    // September 12 when the NEXT Gregorian year is leap.
    // Otherwise September 11.
    const newYearDay = isGregorianLeapYear(gregorianYear + 1)
        ? 12
        : 11;

    let ethiopianYear;

    const septemberNewYear = new Date(Date.UTC(
        gregorianYear,
        8,
        newYearDay
    ));

    if (gregorianDate >= septemberNewYear) {
        ethiopianYear = gregorianYear - 7;
    } else {
        ethiopianYear = gregorianYear - 8;
    }

    // Calculate Ethiopian New Year
    const startYear = ethiopianYear + 7;

    const startDay = isGregorianLeapYear(startYear + 1)
        ? 12
        : 11;

    const ethiopianNewYear = new Date(Date.UTC(
        startYear,
        8,
        startDay
    ));

    // Calculate days since Ethiopian New Year
    const difference = Math.floor(
        (gregorianDate.getTime() - ethiopianNewYear.getTime())
        / 86400000
    );

    const month = Math.floor(difference / 30) + 1;
    const day = (difference % 30) + 1;

    return {
        year: ethiopianYear,
        month: month,
        day: day,
        monthName: ETHIOPIAN_MONTHS[month - 1]
    };
}


// ==========================================
// 4. FORMAT ETHIOPIAN DATE
// ==========================================

function formatEthiopianDate(date) {

    const ethiopianDate = gregorianToEthiopian(date);

    return (
        ethiopianDate.day +
        " " +
        ethiopianDate.monthName +
        " " +
        ethiopianDate.year
    );

}


// ==========================================
// 5. ETHIOPIAN DATE TO STRING
// ==========================================

function getEthiopianDateString(date) {

    const ethiopianDate = gregorianToEthiopian(date);

    return (
        ethiopianDate.year +
        "-" +
        String(ethiopianDate.month).padStart(2, "0") +
        "-" +
        String(ethiopianDate.day).padStart(2, "0")
    );

}


// ==========================================
// 6. GET ETHIOPIAN MONTH NAME
// ==========================================

function getEthiopianMonthName(month) {

    if (month < 1 || month > 13) {
        return "";
    }

    return ETHIOPIAN_MONTHS[month - 1];

}


// ==========================================
// 7. FORMAT ETHIOPIAN MONTH AND YEAR
// ==========================================

function formatEthiopianMonthYear(month, year) {

    return ETHIOPIAN_MONTHS[month - 1] + " " + year;

}


// ==========================================
// END OF ETHIOPIAN CALENDAR
// ==========================================

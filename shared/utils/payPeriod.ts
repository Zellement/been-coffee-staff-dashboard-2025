/**
 * Pay periods start on the Monday of the week holding the month's last
 * Friday, and run until the next one starts. Shared by the app and the
 * server so both agree on where the current period begins.
 */

const getLastFriday = (year: number, month: number): Date => {
    const lastDay = new Date(year, month + 1, 0)
    const dow = lastDay.getDay() // Friday = 5
    const diff = dow >= 5 ? dow - 5 : dow + 2
    return new Date(year, month, lastDay.getDate() - diff)
}

const getPreviousMonday = (date: Date): Date => {
    const dow = date.getDay() // Monday = 1
    const diff = (dow + 6) % 7
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - diff)
}

export const getPayPeriodStartFrom = (
    date: Date
): { periodStart: Date; lastFriday: Date } => {
    const year = date.getFullYear()
    const month = date.getMonth()

    // Check if we're in the current month's pay period or previous
    const currentMonthLastFriday = getLastFriday(year, month)
    const currentMonthPeriodStart = getPreviousMonday(currentMonthLastFriday)

    // If current date is on or after this month's period start, use current month
    if (date >= currentMonthPeriodStart) {
        return {
            periodStart: currentMonthPeriodStart,
            lastFriday: currentMonthLastFriday
        }
    }

    // Otherwise, use previous month
    const prevMonth = month === 0 ? 11 : month - 1
    const prevMonthYear = month === 0 ? year - 1 : year
    const lastFriday = getLastFriday(prevMonthYear, prevMonth)
    const periodStart = getPreviousMonday(lastFriday)

    return { periodStart, lastFriday }
}

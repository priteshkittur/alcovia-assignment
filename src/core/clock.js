import { getStore } from "./store.js";

export function getCurrentTime() {
    const { meta } = getStore();

    return new Date(meta.now);
}

export function getCurrentTimestamp() {
    return getCurrentTime().getTime();
}

export function getCurrentISOString() {
    const { meta } = getStore();

    return meta.now;
}

export function getTimezone() {
    const { meta } = getStore();

    return meta.timezone;
}

export function isFuture(datetime) {
    return Date.parse(datetime) > getCurrentTimestamp();
}

export function isPast(datetime) {
    return Date.parse(datetime) <= getCurrentTimestamp();
}

export function normalizeDate(date) {
    if (!date) {
        return null;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(date)) {
        const [day, month, year] = date.split("/");

        return `${year}-${month}-${day}`;
    }

    return date;
}

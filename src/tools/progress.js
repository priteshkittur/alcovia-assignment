import { getStore } from "../core/store.js";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import {
    invalidRequest
} from "../core/errors.js";

import {
    normalizeDate
} from "../core/clock.js";

function formatProgressEntry(entry) {
    return {
        log_id: entry.log_id,
        student_id: entry.student_id,
        date: normalizeDate(entry.date),
        text: entry.text
    };
}

export function getProgress(caller, args) {
    const {
        student_id,
        from,
        to
    } = args;

    authorizeStudentAccess(caller, student_id);

    if (from && to && from > to) {
        throw invalidRequest(
            "The start date cannot be after the end date."
        );
    }

    const { progressLogs } = getStore();

    const entries = progressLogs
        .filter(entry => {
            return entry.student_id === student_id;
        })
        .map(formatProgressEntry)
        .filter(entry => {
            if (from && entry.date < from) {
                return false;
            }

            if (to && entry.date > to) {
                return false;
            }

            return true;
        })
        .sort((a, b) => {
            return a.date.localeCompare(b.date);
        });

    return {
        entries
    };
}

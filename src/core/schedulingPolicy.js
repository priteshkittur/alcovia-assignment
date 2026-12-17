import {
    getCurrentTimestamp,
    getTimezone
} from "./clock.js";

import {
    invalidRequest
} from "./errors.js";

import {
    readActions
} from "./actionLog.js";

const MINIMUM_NOTICE_HOURS = 12;

const MAX_MONTHLY_RESCHEDULES = 3;

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

const MILLISECONDS_PER_MINUTE = 60 * 1000;

function getLocalDateParts(datetime) {
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: getTimezone(),
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });

    const parts = formatter.formatToParts(
        new Date(datetime)
    );

    const values = {};

    for (const part of parts) {
        if (part.type !== "literal") {
            values[part.type] = part.value;
        }
    }

    return values;
}

function getMonthKey(datetime) {
    const { year, month } = getLocalDateParts(datetime);

    return `${year}-${month}`;
}

export function validateSessionEligibility(
    session,
    student
) {
    if (student.status !== "active") {
        throw invalidRequest(
            "Sessions cannot be rescheduled for an inactive or paused student."
        );
    }

    if (session.status !== "scheduled") {
        throw invalidRequest(
            "Only scheduled sessions can be rescheduled."
        );
    }

    const originalTime = Date.parse(session.start);

    const currentTime = getCurrentTimestamp();

    if (!Number.isFinite(originalTime)) {
        throw invalidRequest(
            "The original session time cannot be verified."
        );
    }

    if (originalTime <= currentTime) {
        throw invalidRequest(
            "Past sessions cannot be rescheduled."
        );
    }

    const remainingTime = originalTime - currentTime;

    const minimumNotice =
        MINIMUM_NOTICE_HOURS * MILLISECONDS_PER_HOUR;

    if (remainingTime < minimumNotice) {
        throw invalidRequest(
            "Rescheduling requires at least 12 hours of notice."
        );
    }
}

export function validateNewDatetime(
    session,
    newDatetime
) {
    const newTime = Date.parse(newDatetime);

    const originalTime = Date.parse(session.start);

    if (!Number.isFinite(newTime)) {
        throw invalidRequest(
            "The requested datetime is invalid."
        );
    }

    if (newTime <= getCurrentTimestamp()) {
        throw invalidRequest(
            "The new session time must be in the future."
        );
    }

    if (newTime === originalTime) {
        throw invalidRequest(
            "The new session time must differ from the existing time."
        );
    }
}

export function validateWinterBreak(newDatetime) {
    const { month, day } = getLocalDateParts(newDatetime);

    const monthDay = `${month}-${day}`;

    const duringWinterBreak =
        monthDay >= "12-30" ||
        monthDay <= "01-03";

    if (duringWinterBreak) {
        throw invalidRequest(
            "Sessions cannot be scheduled during the winter break from December 30 to January 3."
        );
    }
}

export function validateMonthlyLimit(studentId) {
    const actions = readActions();

    const currentMonth = getMonthKey(
        getCurrentTimestamp()
    );

    const previousReschedules = actions.filter(action => {
        return (
            action.tool === "reschedule_session" &&
            action.student_id === studentId &&
            getMonthKey(action.timestamp) === currentMonth
        );
    });

    if (
        previousReschedules.length >=
        MAX_MONTHLY_RESCHEDULES
    ) {
        throw invalidRequest(
            "The monthly limit of three reschedules has been reached."
        );
    }
}

export function hasOverlap(
    firstStart,
    firstDuration,
    secondStart,
    secondDuration
) {
    const firstEnd =
        firstStart +
        firstDuration * MILLISECONDS_PER_MINUTE;

    const secondEnd =
        secondStart +
        secondDuration * MILLISECONDS_PER_MINUTE;

    return (
        firstStart < secondEnd &&
        secondStart < firstEnd
    );
}

export function validateSchedulingConflicts(
    session,
    newDatetime,
    sessions
) {
    const newStart = Date.parse(newDatetime);

    for (const existingSession of sessions) {
        if (
            existingSession.session_id === session.session_id
        ) {
            continue;
        }

        if (existingSession.status !== "scheduled") {
            continue;
        }

        const sameStudent =
            existingSession.student_id === session.student_id;

        const sameMentor =
            existingSession.mentor_id === session.mentor_id;

        if (!sameStudent && !sameMentor) {
            continue;
        }

        const existingStart = Date.parse(
            existingSession.start
        );

        const conflict = hasOverlap(
            newStart,
            session.duration_min,
            existingStart,
            existingSession.duration_min
        );

        if (conflict) {
            throw invalidRequest(
                "The requested time is unavailable. Please choose another time."
            );
        }
    }
}

import { getStore } from "../core/store.js";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import {
    isFuture,
    isPast
} from "../core/clock.js";

import {
    notFound
} from "../core/errors.js";

import {
    appendAction
} from "../core/actionLog.js";

import {
    validateSessionEligibility,
    validateNewDatetime,
    validateWinterBreak,
    validateMonthlyLimit,
    validateSchedulingConflicts
} from "../core/schedulingPolicy.js";

export function formatSession(session) {
    return {
        session_id: session.session_id,
        student_id: session.student_id,
        type: session.type,
        mentor_name: session.mentor_name,
        start: session.start,
        duration_min: session.duration_min,
        status: session.status,
        summary: session.summary_for_family || null
    };
}

function matchesSessionStatus(session, status) {
    if (status === "upcoming") {
        return (
            session.status === "scheduled" &&
            isFuture(session.start)
        );
    }

    if (status === "past") {
        return isPast(session.start);
    }

    return true;
}

export function listSessions(caller, args) {
    const {
        student_id,
        status
    } = args;

    authorizeStudentAccess(caller, student_id);

    const { sessions } = getStore();

    const filteredSessions = sessions
        .filter(session => {
            return session.student_id === student_id;
        })
        .filter(session => {
            return matchesSessionStatus(
                session,
                status
            );
        })
        .sort((a, b) => {
            return Date.parse(a.start) - Date.parse(b.start);
        })
        .map(formatSession);

    return {
        sessions: filteredSessions
    };
}

export function rescheduleSession(caller, args) {
    const {
        session_id,
        new_datetime
    } = args;

    const { sessions } = getStore();

    const session = sessions.find(
        session => session.session_id === session_id
    );

    if (!session) {
        throw notFound(
            "The requested session was not found."
        );
    }

    const student = authorizeStudentAccess(
        caller,
        session.student_id
    );

    validateSessionEligibility(
        session,
        student
    );

    validateNewDatetime(
        session,
        new_datetime
    );

    validateWinterBreak(new_datetime);

    validateMonthlyLimit(session.student_id);

    validateSchedulingConflicts(
        session,
        new_datetime,
        sessions
    );

    const previousDatetime = session.start;

    appendAction({
        tool: "reschedule_session",
        caller_id: caller.caller_id,
        role: caller.role,
        student_id: session.student_id,
        session_id: session.session_id,
        previous_datetime: previousDatetime,
        new_datetime
    });

    session.start = new_datetime;

    return {
        session: formatSession(session)
    };
}

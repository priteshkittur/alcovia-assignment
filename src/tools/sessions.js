import { getStore } from "../core/store.js";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import {
    isFuture,
    isPast
} from "../core/clock.js";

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

import { randomUUID } from "node:crypto";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import {
    appendAction
} from "../core/actionLog.js";

export function logFeedback(caller, args) {
    const {
        student_id,
        text
    } = args;

    const student = authorizeStudentAccess(
        caller,
        student_id
    );

    const feedbackId = `FB-${randomUUID()}`;

    const feedback = {
        feedback_id: feedbackId,
        student_id: student.student_id
    };

    appendAction({
        tool: "log_feedback",
        caller_id: caller.caller_id,
        role: caller.role,
        feedback_id: feedbackId,
        student_id: student.student_id,
        text
    });

    return {
        feedback
    };
}

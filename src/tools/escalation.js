import { randomUUID } from "node:crypto";

import { getStore } from "../core/store.js";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import {
    appendAction
} from "../core/actionLog.js";

import {
    notFound
} from "../core/errors.js";

export function escalateToCoach(caller, args) {
    const {
        student_id,
        reason,
        summary
    } = args;

    const student = authorizeStudentAccess(
        caller,
        student_id
    );

    const { coaches } = getStore();

    const assignedCoach = coaches.find(coach => {
        return (
            coach.coach_id === student.coach_id &&
            coach.student_ids.includes(student_id)
        );
    });

    if (!assignedCoach) {
        throw notFound(
            "A verified assigned coach could not be found."
        );
    }

    const taskId = `T-${randomUUID()}`;

    const task = {
        task_id: taskId,
        student_id: student.student_id,
        coach_id: assignedCoach.coach_id,
        reason
    };

    appendAction({
        tool: "escalate_to_coach",
        caller_id: caller.caller_id,
        role: caller.role,
        task_id: taskId,
        student_id: student.student_id,
        coach_id: assignedCoach.coach_id,
        reason,
        summary
    });

    return {
        task
    };
}

import { getStore } from "../core/store.js";

import {
    authorizeStudentAccess
} from "../core/authorization.js";

import { notFound } from "../core/errors.js";

export function getRoadmap(caller, args) {
    const { student_id } = args;

    authorizeStudentAccess(caller, student_id);

    const { roadmaps } = getStore();

    const roadmap = roadmaps.find(
        roadmap => roadmap.student_id === student_id
    );

    if (!roadmap) {
        throw notFound(
            "No roadmap has been recorded for this student."
        );
    }

    return {
        student_id: roadmap.student_id,
        updated_at: roadmap.updated_at,
        goals: roadmap.goals
    };
}

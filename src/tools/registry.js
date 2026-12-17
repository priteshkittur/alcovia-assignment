import { toolSchemas } from "../schemas/toolSchemas.js";

import { listStudents } from "./students.js";

import { getRoadmap } from "./roadmap.js";

import { getProgress } from "./progress.js";

import {
    listSessions,
    rescheduleSession
} from "./sessions.js";

import { searchFAQs } from "./faqs.js";

const descriptions = {
    list_students:
        "List students accessible to the authenticated caller. " +
        "Optionally filter by name. Use this before other student " +
        "tools when the student's identity is uncertain. If multiple " +
        "students match, ask the caller to choose.",

    get_roadmap:
        "Retrieve recorded goals and milestones for an accessible " +
        "student using their exact student ID. Check recent progress " +
        "before claiming that a milestone is complete. If roadmap " +
        "and progress records disagree, explain the discrepancy " +
        "and recommend verification with the assigned coach.",

    list_sessions:
        "Retrieve an accessible student's sessions. Use upcoming " +
        "for future sessions or past for previous sessions. " +
        "Omit status to retrieve both. Use this tool to identify " +
        "the correct session before requesting a reschedule.",

    get_progress:
        "Retrieve recorded progress for an accessible student. " +
        "Optionally provide inclusive from and to dates in YYYY-MM-DD " +
        "format. Missing entries do not prove that no progress occurred.",

    search_faqs:
        "Search current programme FAQs using a natural-language " +
        "question. Ask about one policy at a time. Results are " +
        "restricted to the caller's audience. If no reliable " +
        "answer is found, do not invent a policy. Request " +
        "clarification or offer escalation to the assigned coach.",

    reschedule_session:
        "Move an existing scheduled session to a new future " +
        "datetime. Call only when the user explicitly requests " +
        "a change and the session and replacement time are " +
        "unambiguous. Obtain the session ID from list_sessions. " +
        "Provide an ISO datetime with a timezone offset. " +
        "The tool enforces notice periods, scheduling conflicts, " +
        "winter break and monthly limits. A successful call " +
        "changes the stored schedule. Do not use this tool " +
        "to check availability or retry a successful action.",

    escalate_to_coach:
        "Create a task for the student's assigned coach. Provide " +
        "the exact student ID, reason and factual summary. " +
        "Do not claim that a message has been delivered.",

    log_feedback:
        "Record feedback or a complaint for an accessible student. " +
        "Preserve the caller's meaning. This records feedback and " +
        "does not automatically escalate it to a coach."
};
const handlers = {
    list_students: listStudents,
    get_roadmap: getRoadmap,
    get_progress: getProgress,
    list_sessions: listSessions,
    search_faqs: searchFAQs,
    reschedule_session: rescheduleSession
};
export const toolRegistry = new Map();

for (const [name, description] of Object.entries(descriptions)) {
    toolRegistry.set(name, {
        name,
        description,
        schema: toolSchemas[name],
        handler: handlers[name] ?? null
    });
}

export function getToolDefinitions() {
    return Array.from(toolRegistry.values()).map(
        ({ name, description, schema }) => ({
            name,
            description,
            schema
        })
    );
}

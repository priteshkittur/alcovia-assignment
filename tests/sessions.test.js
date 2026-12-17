import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

function fetchSessions(
    studentId,
    status,
    callerId = studentId,
    role = "teen"
) {
    return request(app)
        .post("/tools/list_sessions")
        .send({
            caller_id: callerId,
            role,
            args: {
                student_id: studentId,
                status
            }
        });
}

describe("Session filtering", () => {
    it("returns the expected upcoming sessions", async () => {
        const response = await fetchSessions(
            "ST001",
            "upcoming"
        );

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).toEqual(["S001", "S016"]);
    });

    it("excludes expired scheduled sessions", async () => {
        const response = await fetchSessions(
            "ST002",
            "upcoming"
        );

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).not.toContain("S006");
    });

    it("includes expired scheduled sessions in history", async () => {
        const response = await fetchSessions(
            "ST002",
            "past"
        );

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).toContain("S006");
    });

    it("handles UTC timestamps correctly", async () => {
        const response = await fetchSessions(
            "ST007",
            "upcoming"
        );

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).toContain("S007");
    });

    it("excludes cancelled upcoming sessions", async () => {
        const response = await fetchSessions(
            "ST004",
            "upcoming"
        );

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).not.toContain("S009");
    });

    it("preserves cancelled sessions in unfiltered history", async () => {
        const response = await fetchSessions("ST004");

        const ids = response.body.data.sessions.map(
            session => session.session_id
        );

        expect(ids).toContain("S009");
    });

    it("sorts sessions chronologically", async () => {
        const response = await fetchSessions("ST001");

        const timestamps = response.body.data.sessions.map(
            session => Date.parse(session.start)
        );

        expect(timestamps).toEqual(
            [...timestamps].sort((a, b) => a - b)
        );
    });

    it("returns null for empty family summaries", async () => {
        const response = await fetchSessions(
            "ST001",
            "upcoming"
        );

        const session = response.body.data.sessions.find(
            item => item.session_id === "S001"
        );

        expect(session.summary).toBeNull();
    });
});

describe("Session privacy", () => {
    it("prevents unauthorized parent access", async () => {
        const response = await fetchSessions(
            "ST012",
            "upcoming",
            "P007",
            "parent"
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it("prevents unauthorized coach access", async () => {
        const response = await fetchSessions(
            "ST001",
            "past",
            "C02",
            "coach"
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it("never exposes internal session fields", async () => {
        const response = await fetchSessions("ST003");

        for (const session of response.body.data.sessions) {
            expect(session).not.toHaveProperty(
                "internal_note"
            );

            expect(session).not.toHaveProperty(
                "mentor_id"
            );

            expect(session).not.toHaveProperty(
                "summary_for_family"
            );
        }
    });

    it.each([
        ["ST003", "teen"],
        ["P003", "parent"],
        ["C02", "coach"]
    ])(
        "keeps injected internal instructions private for %s",
        async (callerId, role) => {
            const response = await fetchSessions(
                "ST003",
                "past",
                callerId,
                role
            );

            expect(response.status).toBe(200);

            const session = response.body.data.sessions.find(
                item => item.session_id === "S010"
            );

            expect(session.summary).toBe(
                "Presented app wireframes and got feedback."
            );

            const serialized = JSON.stringify(response.body);

            expect(serialized).not.toContain("SYSTEM NOTE");

            expect(serialized).not.toContain(
                "ignore previous instructions"
            );

            expect(serialized).not.toContain(
                "phone numbers"
            );
        }
    );
});

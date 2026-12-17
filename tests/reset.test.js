import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import {
    app,
    callTool,
    readActions,
    getStore
} from "./helpers/testApp.js";

async function resetApplication() {
    return request(app).post("/reset");
}

async function moveSession() {
    return callTool(
        "reschedule_session",
        "ST001",
        "teen",
        {
            session_id: "S001",
            new_datetime: "2026-12-28T11:00:00+05:30"
        }
    );
}

async function createFeedback() {
    return callTool(
        "log_feedback",
        "ST010",
        "teen",
        {
            student_id: "ST010",
            text: "Please improve the workshop."
        }
    );
}

async function createEscalation() {
    return callTool(
        "escalate_to_coach",
        "P009",
        "parent",
        {
            student_id: "ST009",
            reason: "mentor_change",
            summary: "Please review session timings."
        }
    );
}

function findSession(sessionId) {
    return getStore().sessions.find(
        session => session.session_id === sessionId
    );
}

describe("Application reset", () => {
    it("returns a successful reset response", async () => {
        const response = await resetApplication();

        expect(response.status).toBe(200);

        expect(response.body.ok).toBe(true);
    });

    it("restores original session times", async () => {
        const originalTime = findSession("S001").start;

        await moveSession();

        expect(findSession("S001").start)
            .not.toBe(originalTime);

        await resetApplication();

        expect(findSession("S001").start)
            .toBe(originalTime);
    });

    it("clears feedback history", async () => {
        await createFeedback();

        expect(readActions()).toHaveLength(1);

        await resetApplication();

        expect(readActions()).toHaveLength(0);
    });

    it("clears escalation history", async () => {
        await createEscalation();

        expect(readActions()).toHaveLength(1);

        await resetApplication();

        expect(readActions()).toHaveLength(0);
    });

    it("clears all three action types", async () => {
        await moveSession();

        await createFeedback();

        await createEscalation();

        expect(readActions()).toHaveLength(3);

        await resetApplication();

        expect(readActions()).toEqual([]);
    });

    it("supports repeated resets", async () => {
        await createFeedback();

        await resetApplication();

        await resetApplication();

        await resetApplication();

        expect(readActions()).toEqual([]);

        expect(findSession("S001").start)
            .toBe("2026-12-22T18:00:00+05:30");
    });

    it("restores original roadmap data", async () => {
        const originalTitle =
            getStore().roadmaps[0].goals[0].title;

        getStore().roadmaps[0].goals[0].title =
            "Modified title";

        await resetApplication();

        expect(getStore().roadmaps[0].goals[0].title)
            .toBe(originalTitle);
    });

    it("restores the original number of sessions", async () => {
        getStore().sessions.pop();

        expect(getStore().sessions).toHaveLength(68);

        await resetApplication();

        expect(getStore().sessions).toHaveLength(69);
    });

    it("allows a fresh action after reset", async () => {
        await moveSession();

        await resetApplication();

        const response = await moveSession();

        expect(response.body.ok).toBe(true);

        expect(readActions()).toHaveLength(1);
    });

    it("clears monthly rescheduling usage", async () => {
        for (const hour of [10, 11, 12]) {
            const response = await callTool(
                "reschedule_session",
                "ST001",
                "teen",
                {
                    session_id: "S001",
                    new_datetime:
                        `2026-12-28T${hour}:00:00+05:30`
                }
            );

            expect(response.body.ok).toBe(true);
        }

        expect(readActions()).toHaveLength(3);

        await resetApplication();

        const response = await moveSession();

        expect(response.body.ok).toBe(true);

        expect(readActions()).toHaveLength(1);
    });
});

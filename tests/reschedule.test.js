import {
    describe,
    it,
    expect,
    beforeEach,
    afterAll
} from "vitest";

import request from "supertest";

import {
    mkdtempSync,
    rmSync
} from "node:fs";

import { tmpdir } from "node:os";

import { join } from "node:path";

const tempDirectory = mkdtempSync(
    join(tmpdir(), "alcovia-reschedule-")
);

process.env.ACTION_LOG_PATH = join(
    tempDirectory,
    "actions_log.jsonl"
);

const { default: app } = await import("../src/app.js");

const { readActions } = await import(
    "../src/core/actionLog.js"
);

const { resetStore, getStore } = await import(
    "../src/core/store.js"
);

const { recoverState } = await import(
    "../src/core/recovery.js"
);

const {
    hasOverlap,
    validateSessionEligibility
} = await import("../src/core/schedulingPolicy.js");

beforeEach(async () => {
    await request(app)
        .post("/reset")
        .expect(200);
});

afterAll(() => {
    delete process.env.ACTION_LOG_PATH;

    rmSync(tempDirectory, {
        recursive: true,
        force: true
    });
});

function reschedule(
    sessionId,
    newDatetime,
    callerId = "ST001",
    role = "teen"
) {
    return request(app)
        .post("/tools/reschedule_session")
        .send({
            caller_id: callerId,
            role,
            args: {
                session_id: sessionId,
                new_datetime: newDatetime
            }
        });
}

function getSession(sessionId) {
    return getStore().sessions.find(
        session => session.session_id === sessionId
    );
}

describe("Successful rescheduling", () => {
    it("matches the supplied successful scenario", async () => {
        const response = await reschedule(
            "S005",
            "2026-12-28T17:30:00+05:30",
            "P014",
            "parent"
        );

        expect(response.status).toBe(200);

        expect(response.body.ok).toBe(true);

        expect(response.body.data.session.start)
            .toBe("2026-12-28T17:30:00+05:30");

        expect(response.body.data.session.session_id)
            .toBe("S005");
    });

    it("updates subsequent session retrieval", async () => {
        const newTime = "2026-12-28T17:30:00+05:30";

        await reschedule(
            "S005",
            newTime,
            "P014",
            "parent"
        );

        const response = await request(app)
            .post("/tools/list_sessions")
            .send({
                caller_id: "P014",
                role: "parent",
                args: {
                    student_id: "ST014",
                    status: "upcoming"
                }
            });

        const session = response.body.data.sessions.find(
            item => item.session_id === "S005"
        );

        expect(session.start).toBe(newTime);
    });

    it("records exactly one successful action", async () => {
        await reschedule(
            "S001",
            "2026-12-28T11:00:00+05:30"
        );

        const actions = readActions();

        expect(actions).toHaveLength(1);

        expect(actions[0].tool)
            .toBe("reschedule_session");

        expect(actions[0].timestamp)
            .toBe("2026-12-21T10:00:00+05:30");

        expect(actions[0].previous_datetime)
            .toBe("2026-12-22T18:00:00+05:30");
    });

    it("does not expose private session fields", async () => {
        const response = await reschedule(
            "S001",
            "2026-12-28T11:00:00+05:30"
        );

        expect(response.body.data.session)
            .not.toHaveProperty("internal_note");

        expect(response.body.data.session)
            .not.toHaveProperty("mentor_id");
    });
});

describe("Rescheduling authorization", () => {
    it.each([
        ["P002", "parent"],
        ["C02", "coach"],
        ["ST002", "teen"]
    ])(
        "rejects unauthorized caller %s",
        async (callerId, role) => {
            const response = await reschedule(
                "S001",
                "2026-12-28T11:00:00+05:30",
                callerId,
                role
            );

            expect(response.body.error.code)
                .toBe("forbidden");

            expect(readActions()).toHaveLength(0);
        }
    );

    it("rejects unknown sessions", async () => {
        const response = await reschedule(
            "S999",
            "2026-12-28T11:00:00+05:30"
        );

        expect(response.body.error.code)
            .toBe("not_found");
    });
});

describe("Session eligibility", () => {
    it.each([
        ["S006", "ST002"],
        ["S007", "ST007"],
        ["S008", "ST010"],
        ["S009", "ST004"]
    ])(
        "rejects ineligible session %s",
        async (sessionId, studentId) => {
            const response = await reschedule(
                sessionId,
                "2026-12-28T11:00:00+05:30",
                studentId
            );

            expect(response.body.error.code)
                .toBe("invalid_request");

            expect(readActions()).toHaveLength(0);
        }
    );

    it("allows exactly twelve hours of notice", () => {
        const session = {
            status: "scheduled",
            start: "2026-12-21T22:00:00+05:30"
        };

        const student = {
            status: "active"
        };

        expect(() => {
            validateSessionEligibility(
                session,
                student
            );
        }).not.toThrow();
    });

    it("rejects less than twelve hours of notice", () => {
        const session = {
            status: "scheduled",
            start: "2026-12-21T21:59:00+05:30"
        };

        expect(() => {
            validateSessionEligibility(
                session,
                { status: "active" }
            );
        }).toThrow("12 hours");
    });

    it("rejects paused students", () => {
        expect(() => {
            validateSessionEligibility(
                {
                    status: "scheduled",
                    start: "2026-12-28T17:30:00+05:30"
                },
                {
                    status: "paused"
                }
            );
        }).toThrow("paused");
    });
});

describe("Datetime validation", () => {
    it.each([
        "2026-12-20T10:00:00+05:30",
        "2026-12-21T10:00:00+05:30",
        "2026-12-22T18:00:00+05:30",
        "2026-12-30T11:00:00+05:30",
        "2026-12-31T11:00:00+05:30",
        "2027-01-01T11:00:00+05:30",
        "2027-01-03T11:00:00+05:30",
        "2026-12-29T19:00:00Z",
        "invalid-datetime"
    ])(
        "rejects invalid or restricted datetime %s",
        async datetime => {
            const response = await reschedule(
                "S001",
                datetime
            );

            expect(response.body.error.code)
                .toBe("invalid_request");

            expect(readActions()).toHaveLength(0);
        }
    );
});

describe("Scheduling conflicts", () => {
    it("rejects a mentor overlap", async () => {
        const response = await reschedule(
            "S001",
            "2026-12-26T16:15:00+05:30"
        );

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("rejects a student overlap", async () => {
        const response = await reschedule(
            "S001",
            "2027-01-05T17:15:00+05:30"
        );

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("allows back-to-back sessions", async () => {
        const response = await reschedule(
            "S001",
            "2026-12-26T16:45:00+05:30"
        );

        expect(response.body.ok).toBe(true);
    });

    it("detects partially overlapping intervals", () => {
        expect(
            hasOverlap(
                0,
                45,
                30 * 60000,
                45
            )
        ).toBe(true);
    });

    it("allows adjacent intervals", () => {
        expect(
            hasOverlap(
                0,
                45,
                45 * 60000,
                45
            )
        ).toBe(false);
    });
});

describe("Monthly rescheduling limits", () => {
    it("allows three changes and rejects the fourth", async () => {
        const times = [
            "2026-12-28T10:00:00+05:30",
            "2026-12-28T11:00:00+05:30",
            "2026-12-28T12:00:00+05:30"
        ];

        for (const time of times) {
            const response = await reschedule(
                "S001",
                time
            );

            expect(response.body.ok).toBe(true);
        }

        const fourth = await reschedule(
            "S001",
            "2026-12-28T13:00:00+05:30"
        );

        expect(fourth.body.error.code)
            .toBe("invalid_request");

        expect(readActions()).toHaveLength(3);

        expect(getSession("S001").start)
            .toBe(times[2]);
    });

    it("shares the monthly limit across authorized callers", async () => {
        const callers = [
            ["ST001", "teen"],
            ["P001", "parent"],
            ["C01", "coach"]
        ];

        for (let i = 0; i < callers.length; i++) {
            const [callerId, role] = callers[i];

            const response = await reschedule(
                "S001",
                `2026-12-28T${10 + i}:00:00+05:30`,
                callerId,
                role
            );

            expect(response.body.ok).toBe(true);
        }

        const response = await reschedule(
            "S001",
            "2026-12-28T14:00:00+05:30"
        );

        expect(response.body.error.code)
            .toBe("invalid_request");

        expect(readActions()).toHaveLength(3);
    });
});

describe("Action integrity and recovery", () => {
    it("does not mutate state after a failed action", async () => {
        const originalTime = getSession("S001").start;

        await reschedule(
            "S001",
            "2026-12-31T12:00:00+05:30"
        );

        expect(getSession("S001").start)
            .toBe(originalTime);

        expect(readActions()).toHaveLength(0);
    });

    it("restores session changes from the action log", async () => {
        const newTime = "2026-12-28T11:00:00+05:30";

        await reschedule("S001", newTime);

        resetStore();

        expect(getSession("S001").start)
            .toBe("2026-12-22T18:00:00+05:30");

        recoverState();

        expect(getSession("S001").start)
            .toBe(newTime);
    });

    it("preserves the latest successful change after recovery", async () => {
        await reschedule(
            "S001",
            "2026-12-28T11:00:00+05:30"
        );

        await reschedule(
            "S001",
            "2026-12-28T12:00:00+05:30"
        );

        resetStore();

        recoverState();

        expect(getSession("S001").start)
            .toBe("2026-12-28T12:00:00+05:30");

        expect(readActions()).toHaveLength(2);
    });
});

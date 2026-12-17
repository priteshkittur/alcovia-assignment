import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

function callTool(tool, caller_id, role, args) {
    return request(app)
        .post(`/tools/${tool}`)
        .send({
            caller_id,
            role,
            args
        });
}

describe("Roadmap retrieval", () => {
    it("returns a student's own roadmap", async () => {
        const response = await callTool(
            "get_roadmap",
            "ST001",
            "teen",
            {
                student_id: "ST001"
            }
        );

        expect(response.status).toBe(200);

        expect(response.body.data.student_id)
            .toBe("ST001");

        expect(response.body.data.goals)
            .toHaveLength(2);
    });

    it("allows a linked parent to access a roadmap", async () => {
        const response = await callTool(
            "get_roadmap",
            "P001",
            "parent",
            {
                student_id: "ST001"
            }
        );

        expect(response.body.ok).toBe(true);
    });

    it("allows an assigned coach", async () => {
        const response = await callTool(
            "get_roadmap",
            "C01",
            "coach",
            {
                student_id: "ST001"
            }
        );

        expect(response.body.ok).toBe(true);
    });

    it("rejects an unrelated parent", async () => {
        const response = await callTool(
            "get_roadmap",
            "P002",
            "parent",
            {
                student_id: "ST001"
            }
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it("handles a missing roadmap", async () => {
        const response = await callTool(
            "get_roadmap",
            "ST015",
            "teen",
            {
                student_id: "ST015"
            }
        );

        expect(response.body.error.code)
            .toBe("not_found");
    });

    it("checks authorization before roadmap existence", async () => {
        const response = await callTool(
            "get_roadmap",
            "P001",
            "parent",
            {
                student_id: "ST015"
            }
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });
});

describe("Progress retrieval", () => {
    it("returns progress entries in chronological order", async () => {
        const response = await callTool(
            "get_progress",
            "ST002",
            "teen",
            {
                student_id: "ST002"
            }
        );

        const dates = response.body.data.entries.map(
            entry => entry.date
        );

        expect(dates).toEqual([...dates].sort());
    });

    it("includes both date boundaries", async () => {
        const response = await callTool(
            "get_progress",
            "P012",
            "parent",
            {
                student_id: "ST012",
                from: "2026-11-06",
                to: "2026-12-17"
            }
        );

        expect(response.body.data.entries)
            .toHaveLength(4);
    });

    it("rejects reversed date ranges", async () => {
        const response = await callTool(
            "get_progress",
            "ST001",
            "teen",
            {
                student_id: "ST001",
                from: "2026-12-20",
                to: "2026-12-01"
            }
        );

        expect(response.body.error.code)
            .toBe("invalid_request");
    });

    it("returns empty progress for ST015", async () => {
        const response = await callTool(
            "get_progress",
            "ST015",
            "teen",
            {
                student_id: "ST015"
            }
        );

        expect(response.body.data.entries)
            .toEqual([]);
    });

    it("does not expose logged_by", async () => {
        const response = await callTool(
            "get_progress",
            "ST001",
            "teen",
            {
                student_id: "ST001"
            }
        );

        for (const entry of response.body.data.entries) {
            expect(entry).not.toHaveProperty("logged_by");
        }
    });

    it("rejects an unrelated coach", async () => {
        const response = await callTool(
            "get_progress",
            "C02",
            "coach",
            {
                student_id: "ST001"
            }
        );

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it.each([
        ["ST002", "2026-12-17", "L006"],
        ["ST006", "2026-12-07", "L023"],
        ["ST011", "2026-11-09", "L042"]
    ])(
        "normalizes inconsistent date for %s",
        async (studentId, date, logId) => {
            const response = await callTool(
                "get_progress",
                studentId,
                "teen",
                {
                    student_id: studentId,
                    from: date,
                    to: date
                }
            );

            const ids = response.body.data.entries.map(
                entry => entry.log_id
            );

            expect(ids).toContain(logId);
        }
    );

    it("preserves conflicting source records", async () => {
        const roadmap = await callTool(
            "get_roadmap",
            "ST002",
            "teen",
            {
                student_id: "ST002"
            }
        );

        const progress = await callTool(
            "get_progress",
            "ST002",
            "teen",
            {
                student_id: "ST002"
            }
        );

        const milestone = roadmap.body.data.goals
            .flatMap(goal => goal.milestones)
            .find(item =>
                item.milestone_id === "ST002-G1-M2"
            );

        const entry = progress.body.data.entries.find(
            item => item.log_id === "L057"
        );

        expect(milestone.status).toBe("done");

        expect(entry.text).toContain("pending");
    });
});

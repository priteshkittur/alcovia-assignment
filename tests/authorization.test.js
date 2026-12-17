import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../src/app.js";

import {
    verifyCaller,
    getAccessibleStudents,
    authorizeStudentAccess
} from "../src/core/authorization.js";

describe("Caller identity verification", () => {
    it("accepts a valid parent", () => {
        const caller = {
            caller_id: "P001",
            role: "parent"
        };

        expect(verifyCaller(caller).parent_id)
            .toBe("P001");
    });

    it("rejects parent impersonating a coach", () => {
        expect(() => verifyCaller({
            caller_id: "P001",
            role: "coach"
        })).toThrow();
    });

    it("rejects teen impersonating a parent", () => {
        expect(() => verifyCaller({
            caller_id: "ST001",
            role: "parent"
        })).toThrow();
    });

    it("rejects an unknown caller", () => {
        expect(() => verifyCaller({
            caller_id: "P999",
            role: "parent"
        })).toThrow();
    });
});

describe("Student authorization", () => {
    it("allows a teen to access their own record", () => {
        const student = authorizeStudentAccess(
            {
                caller_id: "ST001",
                role: "teen"
            },
            "ST001"
        );

        expect(student.student_id).toBe("ST001");
    });

    it("prevents a teen from accessing another teen", () => {
        expect(() => authorizeStudentAccess(
            {
                caller_id: "ST001",
                role: "teen"
            },
            "ST002"
        )).toThrow("You do not have access");
    });

    it("allows a parent to access both children", () => {
        const students = getAccessibleStudents({
            caller_id: "P004",
            role: "parent"
        });

        const ids = students.map(
            student => student.student_id
        );

        expect(ids).toEqual(["ST005", "ST006"]);
    });

    it("allows the first guardian of ST008", () => {
        const student = authorizeStudentAccess(
            {
                caller_id: "P006",
                role: "parent"
            },
            "ST008"
        );

        expect(student.student_id).toBe("ST008");
    });

    it("allows the second guardian of ST008", () => {
        const student = authorizeStudentAccess(
            {
                caller_id: "P007",
                role: "parent"
            },
            "ST008"
        );

        expect(student.student_id).toBe("ST008");
    });

    it("rejects access to unrelated children", () => {
        expect(() => authorizeStudentAccess(
            {
                caller_id: "P007",
                role: "parent"
            },
            "ST012"
        )).toThrow("You do not have access");
    });

    it("allows a coach to access assigned students", () => {
        const students = getAccessibleStudents({
            caller_id: "C01",
            role: "coach"
        });

        expect(students.map(
            student => student.student_id
        )).toEqual([
            "ST001",
            "ST002",
            "ST005",
            "ST008",
            "ST012"
        ]);
    });

    it("rejects an unassigned coach", () => {
        expect(() => authorizeStudentAccess(
            {
                caller_id: "C02",
                role: "coach"
            },
            "ST001"
        )).toThrow("You do not have access");
    });
});

describe("List students API", () => {
    it("returns only authorized students", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "P001",
                role: "parent",
                args: {}
            });

        expect(response.status).toBe(200);

        expect(response.body.data.students)
            .toHaveLength(1);

        expect(response.body.data.students[0].student_id)
            .toBe("ST001");
    });

    it("returns both matching Aaravs", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "C02",
                role: "coach",
                args: {
                    name: "  AARAV  "
                }
            });

        const ids = response.body.data.students.map(
            student => student.student_id
        );

        expect(ids).toEqual(["ST003", "ST011"]);
    });

    it("does not expose phone numbers or parent IDs", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "C01",
                role: "coach",
                args: {}
            });

        for (const student of response.body.data.students) {
            expect(student).not.toHaveProperty("phone");

            expect(student).not.toHaveProperty("parent_ids");

            expect(student).not.toHaveProperty("joined_on");
        }
    });

    it("does not reveal unrelated students through search", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "P001",
                role: "parent",
                args: {
                    name: "Aarav"
                }
            });

        expect(response.body.data.students)
            .toEqual([]);
    });

    it("rejects a caller-role mismatch through HTTP", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "P001",
                role: "coach",
                args: {}
            });

        expect(response.status).toBe(403);

        expect(response.body.error.code)
            .toBe("forbidden");
    });

    it("allows a teen to list only themselves", async () => {
        const response = await request(app)
            .post("/tools/list_students")
            .send({
                caller_id: "ST003",
                role: "teen",
                args: {}
            });

        expect(response.body.data.students)
            .toHaveLength(1);

        expect(response.body.data.students[0].student_id)
            .toBe("ST003");
    });
});

import {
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

const temporaryDirectory = mkdtempSync(
    join(tmpdir(), "alcovia-tests-")
);

const previousLogPath = process.env.ACTION_LOG_PATH;

process.env.ACTION_LOG_PATH = join(
    temporaryDirectory,
    "actions_log.jsonl"
);

const { default: app } = await import(
    "../../src/app.js"
);

const { readActions } = await import(
    "../../src/core/actionLog.js"
);

const { getStore } = await import(
    "../../src/core/store.js"
);

beforeEach(async () => {
    await request(app)
        .post("/reset")
        .expect(200);
});

afterAll(() => {
    if (previousLogPath === undefined) {
        delete process.env.ACTION_LOG_PATH;
    } else {
        process.env.ACTION_LOG_PATH = previousLogPath;
    }

    rmSync(temporaryDirectory, {
        recursive: true,
        force: true
    });
});

export function callTool(tool, callerId, role, args) {
    return request(app)
        .post(`/tools/${tool}`)
        .send({
            caller_id: callerId,
            role,
            args
        });
}

export {
    app,
    readActions,
    getStore
};

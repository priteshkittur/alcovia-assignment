import express from "express";
import { verifyCaller } from "./core/authorization.js";

import {
    toolRegistry,
    getToolDefinitions
} from "./tools/registry.js";

import {
    validateRequest,
    validateArguments
} from "./core/validator.js";

import {
    errorHandler,
    notFound,
    invalidRequest
} from "./core/errors.js";

import { resetStore } from "./core/store.js";

import { clearActionLog } from "./core/actionLog.js";

const app = express();

app.disable("x-powered-by");

app.use(express.json({
    limit: "100kb"
}));

app.get("/tools", (req, res) => {
    return res.json(getToolDefinitions());
});

app.post("/tools/:toolName", async (req, res, next) => {
    try {
        const { toolName } = req.params;

        const tool = toolRegistry.get(toolName);

        if (!tool) {
            throw notFound("The requested tool does not exist.");
        }

        validateRequest(req.body);

        const {
            caller_id,
            role,
            args
        } = req.body;

        validateArguments(toolName, args);

        if (typeof tool.handler !== "function") {
            throw invalidRequest(
                "This tool has not been implemented yet."
            );
        }

        const caller = {
            caller_id,
            role
        };

        verifyCaller(caller);

        const data = await tool.handler(caller, args);

        return res.json({
            ok: true,
            data
        });
    } catch (error) {
        next(error);
    }
});

app.post("/reset", (req, res, next) => {
    try {
        clearActionLog();

        resetStore();

        return res.json({
            ok: true,
            data: {
                reset: true
            }
        });
    } catch (error) {
        next(error);
    }
});

app.use((req, res, next) => {
    next(notFound("Endpoint not found."));
});

app.use(errorHandler);

export default app;

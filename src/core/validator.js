import Ajv from "ajv";
import addFormats from "ajv-formats";

import {
    requestSchema,
    toolSchemas
} from "../schemas/toolSchemas.js";

import {
    invalidRequest
} from "./errors.js";

const ajv = new Ajv({
    allErrors: true,
    strict: true
});

addFormats(ajv);

const validateRequestBody = ajv.compile(requestSchema);

const validators = new Map();

for (const [name, schema] of Object.entries(toolSchemas)) {
    validators.set(
        name,
        ajv.compile(schema)
    );
}

function formatErrors(errors) {
    return errors
        .map((error) => {
            const field = error.instancePath || "Input";

            return `${field} ${error.message}`;
        })
        .join(". ");
}

export function validateRequest(body) {
    const valid = validateRequestBody(body);

    if (!valid) {
        throw invalidRequest(
            formatErrors(validateRequestBody.errors)
        );
    }
}

export function validateArguments(toolName, args) {
    const validate = validators.get(toolName);

    if (!validate) {
        throw invalidRequest("Unknown tool schema.");
    }

    const valid = validate(args);

    if (!valid) {
        throw invalidRequest(
            formatErrors(validate.errors)
        );
    }
}

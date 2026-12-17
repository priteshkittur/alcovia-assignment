export class ToolError extends Error {
    constructor(code, message, statusCode) {
        super(message);

        this.name = "ToolError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

export function forbidden(
    message = "You do not have permission to perform this operation."
) {
    return new ToolError(
        "forbidden",
        message,
        403
    );
}

export function notFound(
    message = "The requested resource was not found."
) {
    return new ToolError(
        "not_found",
        message,
        404
    );
}

export function invalidRequest(
    message = "The request is invalid."
) {
    return new ToolError(
        "invalid_request",
        message,
        400
    );
}

export function needsClarification(
    message = "Please provide more information."
) {
    return new ToolError(
        "needs_clarification",
        message,
        400
    );
}

export function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof ToolError) {
        return res.status(error.statusCode).json({
            ok: false,
            error: {
                code: error.code,
                message: error.message
            }
        });
    }

    if (
        error.type === "entity.parse.failed" ||
        error.type === "entity.too.large"
    ) {
        return res.status(400).json({
            ok: false,
            error: {
                code: "invalid_request",
                message: "Invalid or oversized JSON request."
            }
        });
    }

    console.error("Unexpected server error:", error.message);

    return res.status(500).json({
        ok: false,
        error: {
            code: "invalid_request",
            message: "The operation could not be completed."
        }
    });
}

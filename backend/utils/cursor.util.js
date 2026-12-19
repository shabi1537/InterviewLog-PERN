

exports.encodeCursor = (payload) => {
    if (!payload || typeof payload !== "object") {
        throw new Error("encodeCursor expects an object payload");
    }

    // Example payload: { createdAt: "2026-02-03T10:22:11.123Z" }
    return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
};

exports.decodeCursor = (cursor) => {
    if (!cursor) return null;

    if (typeof cursor !== "string") {
        const error = new Error("Cursor must be a string");
        error.statusCode = 400;
        throw error;
    }

    try {
        const decoded = Buffer.from(cursor, "base64url").toString("utf8");
        const payload = JSON.parse(decoded);

        if (!payload || typeof payload !== "object") {
            const error = new Error("Invalid cursor payload");
            error.statusCode = 400;
            throw error;
        }

        return payload;
    } catch (err) {
        const error = new Error("Invalid cursor");
        error.statusCode = 400;
        throw error;
    }
};

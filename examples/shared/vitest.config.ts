// From Calendar (fragiola/calendar, examples/shared/vitest.config.ts), same author and licence.
import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        name: "examples-shared",
        environment: "node",
        include: ["tests/**/*.test.ts"],
    },
});

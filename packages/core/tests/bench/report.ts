// The benches' report (`pnpm bench`): each hot path's median against its target (AGENTS.md,
// "Hot paths"), printed and, in CI, written to the job summary. A median over its target fails.
import { appendFileSync } from "node:fs";
import { expect } from "vitest";

/** What a bench run returns that the report reads. */
interface BenchResult {
    readonly latency: { readonly p50: number; readonly samplesCount: number };
}

/** Reports a hot path's median (ms) against its target (ms), and fails when it is over. */
export function report(
    hotPath: string,
    result: BenchResult,
    targetMs: number,
): void {
    const { p50, samplesCount } = result.latency;
    const line = `| ${hotPath} | ${p50.toFixed(4)} ms | ${targetMs} ms | ${samplesCount} | ${p50 <= targetMs ? "pass" : "over"} |`;
    process.stdout.write(`${line}\n`);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, `${line}\n`);
    expect(p50, hotPath).toBeLessThanOrEqual(targetMs);
}

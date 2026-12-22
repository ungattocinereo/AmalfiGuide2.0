import { describe, expect, it } from "vitest";
import { SKY, moonPath, skyLook, skyPath } from "./sky";

const winter = { rise: 443, set: 999 };
const summer = { rise: 332, set: 1230 };

describe("skyPath", () => {
    it("starts and ends under the waterline and stays inside the card", () => {
        for (const u of [0, 1]) expect(skyPath(u)[1]).toBeGreaterThan(SKY.horizon + 15);
        for (let u = 0; u <= 1; u += 0.01) expect(skyPath(u)[1]).toBeGreaterThan(20 + 15);
    });

    it("never runs level: it climbs to one crest and then falls", () => {
        const heights = Array.from({ length: 51 }, (_, i) => skyPath(i / 50)[1]);
        const crest = heights.indexOf(Math.min(...heights));
        for (let i = 1; i <= 50; i++) expect(heights[i] < heights[i - 1]).toBe(i <= crest);
        // Nowhere near the crest does it stay within a sun's width for more than a third of the day.
        expect(heights.filter((y) => y - heights[crest] < 30).length).toBeLessThan(18);
    });

    it("moves evenly from left to right", () => {
        expect(skyPath(0.5)[0]).toBeCloseTo(SKY.width / 2);
        expect(skyPath(0.75)[0] - skyPath(0.5)[0]).toBeCloseTo(skyPath(0.5)[0] - skyPath(0.25)[0]);
    });
});

describe("skyLook", () => {
    it.each([winter, summer])("is plain day at noon and plain night late", (sun) => {
        const noon = skyLook((sun.rise + sun.set) / 2, sun);
        expect(noon).toMatchObject({ sunUp: 1, moonUp: 0, night: 0, dawn: 0, golden: 0, dusk: 0, lights: [0, 0, 0] });
        expect(skyLook(sun.set + 80, sun)).toMatchObject({ sunUp: 0, moonUp: 1, night: 1, lights: [1, 1, 1] });
    });

    it("shows the lit night town under the pink sky, before the sun is gone", () => {
        expect(skyLook(winter.set - 20, winter)).toMatchObject({ sunUp: 1, town: 1, night: 0, lights: [1, 1, 1] });
        expect(skyLook(winter.set - 90, winter)).toMatchObject({ town: 0, lights: [0, 0, 0] });
    });

    it("lights the windows one group after another", () => {
        const [a, b, c] = skyLook(winter.set - 55, winter).lights;
        expect(a).toBeGreaterThan(b);
        expect(b).toBeGreaterThan(c);
    });

    it("carries the moon over midnight without a jump", () => {
        const before = skyLook(1439, winter).moon[0];
        const after = skyLook(0, winter).moon[0];
        expect(after).toBeGreaterThan(before);
        expect(after - before).toBeLessThan(0.01);
    });

    it("changes without jumps through the whole day", () => {
        for (let m = 1; m < 1440; m++) {
            const a = skyLook(m - 1, winter);
            const b = skyLook(m, winter);
            for (const key of ["dawn", "golden", "dusk", "night", "town", "moonUp"] as const) expect(Math.abs(a[key] - b[key])).toBeLessThan(0.1);
        }
    });
});

describe("moonPath", () => {
    it("is lit on the right while waxing and on the left while waning", () => {
        expect(moonPath(0.25, 10)).toMatch(/^M0 -10A10 10 0 0 1 0 10/);
        expect(moonPath(0.75, 10)).toMatch(/^M0 -10A10 10 0 0 0 0 10/);
    });
});

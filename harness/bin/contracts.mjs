// The contracts of ARCHITECTURE §7: a JSON Schema check, the definition and overlay limits, and the resolver.
// `tools/check.mjs`, `mf resolve`, and `doctor` share this one copy. No dependencies.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const PROJECT_FILE = ".mindforge/project.json";
// The project zone (ARCHITECTURE §6.2). The harness does not write in it, except the first decision log.
export const CUSTOM_DIR = ".mindforge/custom";

// A subset of JSON Schema: $ref, type, enum, required, properties, additionalProperties, items,
// minItems, minLength, minimum, maximum, pattern. The contracts use no other keyword.
/**
 * Check a value against the supported JSON Schema subset.
 * It returns one message for each problem, and an empty list when the value is valid.
 */
export function validate(value, schema, path, schemas, file) {
    if (schema.$ref) {
        const [target, pointer = ""] = schema.$ref.split("#");
        const doc = schemas.get(target || file);
        const node = pointer.split("/").filter(Boolean).reduce((n, key) => n?.[key], doc);
        if (!node) return [`${path || "/"}: unknown $ref ${schema.$ref}`];
        return validate(value, node, path, schemas, target || file);
    }
    const at = path || "/";
    const type = Array.isArray(value) ? "array" : value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value;
    const types = [schema.type ?? []].flat();
    if (types.length && !types.some((t) => t === type || (t === "number" && type === "integer"))) return [`${at}: is ${type}, not ${types.join(" or ")}`];
    if (schema.enum && !schema.enum.includes(value)) return [`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.join(", ")}`];
    const errors = [];
    if (type === "string") {
        if (schema.minLength && value.length < schema.minLength) errors.push(`${at}: is empty`);
        if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) errors.push(`${at}: ${JSON.stringify(value)} does not match ${schema.pattern}`);
    }
    if (type === "integer" || type === "number") {
        if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${at}: is below ${schema.minimum}`);
        if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${at}: is above ${schema.maximum}`);
    }
    if (type === "array") {
        if (schema.minItems && value.length < schema.minItems) errors.push(`${at}: has fewer than ${schema.minItems} items`);
        if (schema.items) value.forEach((item, i) => errors.push(...validate(item, schema.items, `${path}/${i}`, schemas, file)));
    }
    if (type === "object") {
        for (const key of schema.required ?? []) if (!(key in value)) errors.push(`${at}: has no ${key}`);
        for (const [key, item] of Object.entries(value)) {
            const sub = schema.properties?.[key] ?? schema.additionalProperties;
            if (sub === false) errors.push(`${at}: unknown key ${key}`);
            else if (sub && sub !== true) errors.push(...validate(item, sub, `${path}/${key}`, schemas, file));
        }
    }
    return errors;
}

/** The definition problems that a schema cannot express. */
export function definitionErrors(def) {
    const errors = [];
    const ids = new Set();
    const given = new Set();
    for (const step of def.steps) {
        if (ids.has(step.id)) errors.push(`step ${step.id} is not unique`);
        ids.add(step.id);
        for (const key of step.needs ?? []) if (!given.has(key)) errors.push(`step ${step.id} needs ${key}, but no earlier step gives it`);
        for (const key of step.gives ?? []) given.add(key);
        if (step.gate && step.kind !== "fixed") errors.push(`step ${step.id} has a gate, so it must be fixed`);
    }
    for (const [change, target] of Object.entries(def.returns ?? {})) if (!ids.has(target)) errors.push(`return ${change} goes to an unknown step ${target}`);
    return errors;
}

/** The overlay-limit problems of ARCHITECTURE §6, checked against the base definition. */
export function overlayErrors(overlay, base) {
    const errors = [];
    const steps = new Map(base.steps.map((s) => [s.id, s]));
    for (const key of ["slots", "insert_before", "insert_after", "replace"]) {
        for (const anchor of Object.keys(overlay[key] ?? {})) if (!steps.has(anchor)) errors.push(`${key}: unknown anchor step ${anchor}`);
    }
    for (const [id, step] of Object.entries(overlay.replace ?? {})) {
        const old = steps.get(id);
        if (!old) continue;
        if (old.kind === "fixed") errors.push(`replace: step ${id} is fixed`);
        const lost = (old.gives ?? []).filter((k) => !(step.gives ?? []).includes(k));
        if (lost.length) errors.push(`replace: step ${id} must still give ${lost.join(", ")}`);
    }
    for (const step of Object.values({ ...overlay.insert_before, ...overlay.insert_after }).flat()) {
        if (steps.has(step.id)) errors.push(`an inserted step uses the base ID ${step.id}`);
        if (step.kind === "fixed" || step.gate) errors.push(`inserted step ${step.id} must be default and have no gate`);
    }
    for (const key of ["files", "lines"]) {
        if (overlay.op_limits && base.op_limits && overlay.op_limits[key] > base.op_limits[key]) errors.push(`op_limits.${key} is larger than the base`);
    }
    return errors;
}

/** The ID of a skill or an agent: the last part of a path, without `.md`. */
export function componentId(value) {
    return String(value).replace(/\/+$/, "").split("/").pop().replace(/\.md$/, "");
}

/** All schemas of one contracts folder, by file name. */
export function loadSchemas(dir) {
    return new Map(readdirSync(dir).filter((f) => f.endsWith(".schema.json")).map((f) => [f, JSON.parse(readFileSync(join(dir, f), "utf8"))]));
}

/**
 * The effective process of one project: the base definition with the overlay applied.
 * It returns the problems instead of a process if the overlay breaks a limit. A person reads the problems.
 *
 * @param harnessDir - The folder with `core/contracts/` and `core/workflows/`.
 */
export function resolveProcess(harnessDir, overlay) {
    const schemas = loadSchemas(join(harnessDir, "core", "contracts"));
    const problems = validate(overlay, { $ref: "overlay.schema.json" }, "", schemas, "overlay.schema.json");
    const [type] = String(overlay?.extends ?? "").split("@");
    const file = join(harnessDir, "core", "workflows", `${type}.json`);
    if (!existsSync(file)) return { problems: [...problems, `extends ${overlay?.extends}: no definition core/workflows/${type}.json`] };
    const base = JSON.parse(readFileSync(file, "utf8"));
    const major = String(base.version).split(".")[0];
    if (String(overlay.extends).split("@")[1] !== major) problems.push(`extends ${overlay.extends}, but the definition is ${base.id}@${major}`);
    problems.push(...definitionErrors(base), ...overlayErrors(overlay, base));
    if (problems.length) return { problems };

    const steps = [];
    for (const step of base.steps) {
        steps.push(...(overlay.insert_before?.[step.id] ?? []).map((s) => ({ ...s, layer: "project" })));
        const own = overlay.replace?.[step.id] ? { ...overlay.replace[step.id], layer: "project" } : { ...step, layer: "base" };
        const slot = overlay.slots?.[step.id];
        if (slot) {
            for (const key of ["skills", "rules", "agents", "checks"]) if (slot[key]) own[key] = [...(own[key] ?? []), ...slot[key]];
            if (slot.always) delete own.when;
        }
        steps.push(own);
        steps.push(...(overlay.insert_after?.[step.id] ?? []).map((s) => ({ ...s, layer: "project" })));
    }
    // A skill or an agent is an ID. An old manifest gives a path such as `skills/self-review`, so keep the last part.
    for (const step of steps) for (const key of ["skills", "agents"]) if (step[key]) step[key] = step[key].map(componentId);
    const rules = [...(base.rules ?? []), ...(overlay.rules ?? [])];
    for (const step of steps) {
        const bound = rules.filter((r) => !r.steps || r.steps.includes(step.id)).map((r) => r.file);
        if (bound.length) step.rules = [...new Set([...(step.rules ?? []), ...bound])];
    }
    return {
        problems: [],
        process: {
            definition: `${base.id}@${base.version}`,
            steps,
            floors: [...(base.floors ?? []), ...(overlay.floors ?? [])],
            op_limits: { ...base.op_limits, ...overlay.op_limits },
            returns: base.returns ?? {},
            checks: overlay.checks ?? {},
        },
    };
}

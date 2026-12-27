/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS build script. */
const fs = require("node:fs");
const path = require("node:path");

const Ajv2020 = require("ajv/dist/2020").default;
const addFormats = require("ajv-formats").default;
const standaloneCode = require(
    "ajv/dist/standalone"
).default;

const directory = path.resolve(process.argv[2] ?? path.join(
    __dirname,
    "../src/features/vizo-domains"
));

const schemas = JSON.parse(
    fs.readFileSync(
        path.join(directory, "runtime-schemas.json"),
        "utf8"
    )
);

const ajv = new Ajv2020({
    strict: false,
    allErrors: false,
    coerceTypes: false,
    removeAdditional: false,
    useDefaults: false,
    validateFormats: true,
    ownProperties: true,
    code: {
        source: true,
        esm: false,
        optimize: true
    }
});

addFormats(ajv);

const exportsMap = {};

for (const [key, schema] of Object.entries(schemas)) {

    ajv.addSchema(schema, key);

    const validate = ajv.getSchema(key);

    if (typeof validate !== "function") {
        throw new Error(
            "Schema compilation failed: " + key
        );
    }

    exportsMap[key] = key;
}

const generated = standaloneCode(
    ajv,
    exportsMap
);

fs.writeFileSync(
    path.join(
        directory,
        "generated-validators.cjs"
    ),
    generated
);

console.log(
    "Precompiled validators:",
    Object.keys(exportsMap).length
);

console.log(
    "Generated JavaScript bytes:",
    Buffer.byteLength(generated)
);

console.log(
    "PASS: Standalone validator generation."
);

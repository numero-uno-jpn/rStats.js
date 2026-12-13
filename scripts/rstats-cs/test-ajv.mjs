#!/usr/bin/env node
/**
 * Regression probes for the rStats-CS JSON Schemas.
 *
 * Each schema must accept its current canonical document and reject a document
 * with an unexpected top-level property. This guards against accidentally
 * weakening the schemas while keeping the fixtures derived from real contracts.
 */
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cases = [
  {
    name: "catalog",
    schema: "spec/rstats-cs/schema/catalog.schema.json",
    valid: "spec/rstats-cs/catalog.json",
  },
  {
    name: "common-types",
    schema: "spec/rstats-cs/schema/common-types.schema.json",
    valid: "spec/rstats-cs/common-types.json",
  },
  {
    name: "function",
    schema: "spec/rstats-cs/schema/function.schema.json",
    valid: "spec/rstats-cs/functions/hypothesis-tests/t-test.json",
  },
];

function validate(schema, data) {
  const result = spawnSync(
    "npx",
    [
      "--yes",
      "ajv-cli@5.0.0",
      "validate",
      "--spec=draft2020",
      "-s",
      schema,
      "-d",
      data,
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      shell: process.platform === "win32",
    },
  );
  if (result.error) throw result.error;
  return {
    status: result.status,
    output: [result.stdout, result.stderr].filter(Boolean).join("\n").trim(),
  };
}

const temporaryDirectory = await mkdtemp(join(tmpdir(), "rstats-cs-ajv-"));
let failures = 0;

try {
  for (const testCase of cases) {
    const schema = resolve(repoRoot, testCase.schema);
    const validData = resolve(repoRoot, testCase.valid);

    const accepted = validate(schema, validData);
    if (accepted.status !== 0) {
      failures += 1;
      console.error(
        `FAIL ${testCase.name}: canonical document was rejected\n${accepted.output}`,
      );
      continue;
    }

    const document = JSON.parse(await readFile(validData, "utf8"));
    document.__unexpectedRegressionProperty = true;
    const invalidData = join(temporaryDirectory, `${testCase.name}.invalid.json`);
    await writeFile(invalidData, JSON.stringify(document, null, 2) + "\n");

    const rejected = validate(schema, invalidData);
    if (rejected.status === 0) {
      failures += 1;
      console.error(
        `FAIL ${testCase.name}: schema accepted an unexpected top-level property`,
      );
    } else {
      console.log(`PASS ${testCase.name}: accepts canonical data and rejects unknown properties`);
    }

    if (testCase.name === "function") {
      const malformed = JSON.parse(await readFile(validData, "utf8"));
      const option = malformed.contract.overloads[0].arguments.find((arg) => arg.id === "options").options[0];
      option.__unexpectedOptionProperty = true;
      const malformedPath = join(temporaryDirectory, "function.invalid-option.json");
      await writeFile(malformedPath, JSON.stringify(malformed, null, 2) + "\n");
      const malformedResult = validate(schema, malformedPath);
      if (malformedResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted an unknown option-descriptor property");
      } else {
        console.log("PASS function: rejects unknown option-descriptor properties");
      }

      const wrongType = JSON.parse(await readFile(validData, "utf8"));
      wrongType.contract.overloads[0].arguments.find((arg) => arg.id === "options").options[0].required = "false";
      const wrongTypePath = join(temporaryDirectory, "function.invalid-option-type.json");
      await writeFile(wrongTypePath, JSON.stringify(wrongType, null, 2) + "\n");
      const wrongTypeResult = validate(schema, wrongTypePath);
      if (wrongTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted a non-boolean option required flag");
      } else {
        console.log("PASS function: rejects invalid option required-flag types");
      }

      const invalidAcceptedValue = JSON.parse(await readFile(validData, "utf8"));
      invalidAcceptedValue.contract.overloads[0].arguments.find((arg) => arg.id === "options").options[0].acceptedValues = [42];
      const invalidAcceptedValuePath = join(temporaryDirectory, "function.invalid-accepted-value.json");
      await writeFile(invalidAcceptedValuePath, JSON.stringify(invalidAcceptedValue, null, 2) + "\n");
      const invalidAcceptedValueResult = validate(schema, invalidAcceptedValuePath);
      if (invalidAcceptedValueResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted a non-string accepted-value entry");
      } else {
        console.log("PASS function: rejects non-string accepted-value entries");
      }

      const unknownErrorField = JSON.parse(await readFile(validData, "utf8"));
      unknownErrorField.errors.conditions[0].__undocumented = true;
      const unknownErrorPath = join(temporaryDirectory, "function.invalid-error-field.json");
      await writeFile(unknownErrorPath, JSON.stringify(unknownErrorField, null, 2) + "\n");
      const unknownErrorResult = validate(schema, unknownErrorPath);
      if (unknownErrorResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted an undocumented error-condition property");
      } else {
        console.log("PASS function: rejects undocumented error-condition properties");
      }

      const legacyProperties = JSON.parse(await readFile(validData, "utf8"));
      legacyProperties.contract.overloads[0].arguments.find((arg) => arg.id === "options").properties = {};
      const legacyPropertiesPath = join(temporaryDirectory, "function.legacy-properties.json");
      await writeFile(legacyPropertiesPath, JSON.stringify(legacyProperties, null, 2) + "\n");
      const legacyPropertiesResult = validate(schema, legacyPropertiesPath);
      if (legacyPropertiesResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted the legacy properties-map representation");
      } else {
        console.log("PASS function: rejects legacy properties-map representation");
      }
    }
  }
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}

if (failures > 0) {
  console.error(`rStats-CS Ajv regression checks failed (${failures}).`);
  process.exitCode = 1;
} else {
  console.log("rStats-CS Ajv regression checks passed (3 schemas).");
}

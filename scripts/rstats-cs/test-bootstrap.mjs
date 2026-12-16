#!/usr/bin/env node
/** Mutation tests for the dependency-free rStats-CS bootstrap validator. */
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const tempRoot = await mkdtemp(join(tmpdir(), "rstats-cs-bootstrap-"));
const specRoot = resolve(tempRoot, "spec/rstats-cs");
const registryPath = resolve(specRoot, "common-types.json");
const validatorPath = resolve(tempRoot, "scripts/rstats-cs/validate.mjs");
let failures = 0;

function runValidator() {
  const result = spawnSync(process.execPath, [validatorPath], { cwd: tempRoot, encoding: "utf8" });
  if (result.error) throw result.error;
  return { status: result.status, output: [result.stdout, result.stderr].filter(Boolean).join("\n") };
}

async function expectFailure(name, mutate, expectedMessage, originalRegistry) {
  const document = JSON.parse(JSON.stringify(originalRegistry));
  mutate(document);
  await writeFile(registryPath, JSON.stringify(document, null, 2) + "\n");
  const result = runValidator();
  if (result.status === 0 || !result.output.includes(expectedMessage)) {
    failures += 1;
    process.stderr.write("FAIL " + name + ": expected validator failure containing " + expectedMessage + "\n" + result.output + "\n");
  } else {
    process.stdout.write("PASS " + name + "\n");
  }
}

async function expectSpecFailure(name, specRelativePath, mutate, expectedMessage) {
  const path = resolve(specRoot, specRelativePath);
  const original = await readFile(path, "utf8");
  try {
    const document = JSON.parse(original);
    mutate(document);
    await writeFile(path, JSON.stringify(document, null, 2) + "\n");
    const result = runValidator();
    if (result.status === 0 || !result.output.includes(expectedMessage)) {
      failures += 1;
      process.stderr.write("FAIL " + name + ": expected validator failure containing " + expectedMessage + "\n" + result.output + "\n");
    } else {
      process.stdout.write("PASS " + name + "\n");
    }
  } finally {
    await writeFile(path, original);
  }
}

try {
  await mkdir(dirname(specRoot), { recursive: true });
  await cp(resolve(repoRoot, "spec/rstats-cs"), specRoot, {
    recursive: true,
    filter: (source) => !source.startsWith(resolve(repoRoot, "spec/rstats-cs/generated")),
  });
  await mkdir(dirname(validatorPath), { recursive: true });
  await cp(resolve(repoRoot, "scripts/rstats-cs/validate.mjs"), validatorPath);

  const catalog = JSON.parse(await readFile(resolve(specRoot, "catalog.json"), "utf8"));
  for (const entry of catalog.catalog) {
    const spec = JSON.parse(await readFile(resolve(specRoot, entry.spec), "utf8"));
    const references = [
      ...["tests", "fixtures", "oracle"].flatMap((kind) => spec.verification?.[kind] ?? []),
      ...(spec.verification?.comparisons ?? []).flatMap((item) => [item.test, item.fixture.split("#")[0], item.via]),
      ...(spec.verification?.fuzz ?? []).map((item) => item.fixture),
    ].filter(Boolean);
    for (const reference of new Set(references)) {
      const target = resolve(tempRoot, reference);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, "");
    }
    const source = spec.implementations?.typescript?.source;
    if (source) {
      const target = resolve(tempRoot, source);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, "");
    }
  }

  const originalRegistry = JSON.parse(await readFile(registryPath, "utf8"));
  const canonical = runValidator();
  if (canonical.status !== 0) {
    failures += 1;
    process.stderr.write("FAIL canonical registry: validator rejected current registry\n" + canonical.output + "\n");
  } else {
    process.stdout.write("PASS canonical registry\n");
  }

  await expectFailure("unknown record field type", (doc) => {
    doc.types.find((type) => type.id === "p-adjust-options").fields[0].type = "not-registered";
  }, "unknown field type", originalRegistry);

  await expectFailure("semantic variant reference cycle", (doc) => {
    doc.types.find((type) => type.id === "numeric-input").variants[0] = "numeric-input";
  }, "cyclic semantic variant reference", originalRegistry);

  await expectFailure("malformed record field descriptor", (doc) => {
    doc.types.find((type) => type.id === "p-adjust-options").fields[0] = null;
  }, "malformed field descriptor", originalRegistry);

  await expectFailure("duplicate record field ID", (doc) => {
    doc.types.find((type) => type.id === "p-adjust-options").fields[1].id = "method";
  }, "duplicate field ID", originalRegistry);

  await expectFailure("invalid fixed vector length", (doc) => {
    doc.types.find((type) => type.id === "count-pair").length = 0;
  }, "length must be a positive integer", originalRegistry);

  await expectFailure("invalid vector element reference", (doc) => {
    doc.types.find((type) => type.id === "numeric-vector").elementType = "not-registered";
  }, "elementType must reference a registered scalar", originalRegistry);

  await expectFailure("invalid vector item reference", (doc) => {
    doc.types.find((type) => type.id === "expression-argument-vector").itemType = "not-registered";
  }, "references unknown itemType", originalRegistry);

  await expectFailure("invalid map value reference", (doc) => {
    doc.types.find((type) => type.id === "formula-state-map").valueType = "not-registered";
  }, "must reference a registered valueType", originalRegistry);

  await expectFailure("unknown semantic variant", (doc) => {
    doc.types.find((type) => type.id === "numeric-input").variants[0] = "not-registered";
  }, "references unknown variant", originalRegistry);

  await expectFailure("option accepted-value domain mismatch", (doc) => {
    doc.types.find((type) => type.id === "alternative-hypothesis").acceptedValues.pop();
  }, "acceptedValues differ from the shared semantic type domain", originalRegistry);

  await writeFile(registryPath, JSON.stringify(originalRegistry, null, 2) + "\n");

  const pAdjustSpecPath = "functions/hypothesis-tests/p-adjust.json";
  await expectSpecFailure("option is absent from shared record", pAdjustSpecPath, (spec) => {
    spec.contract.overloads[0].arguments.find((argument) => argument.id === "options")
      .options.find((option) => option.id === "method").id = "unknownMethod";
  }, "is not declared by shared record type");

  await expectSpecFailure("option type differs from shared record", pAdjustSpecPath, (spec) => {
    spec.contract.overloads[0].arguments.find((argument) => argument.id === "options")
      .options.find((option) => option.id === "method").type = "number";
  }, "differs from shared record metadata");

  await expectSpecFailure("option requiredness differs from shared record", pAdjustSpecPath, (spec) => {
    spec.contract.overloads[0].arguments.find((argument) => argument.id === "options")
      .options.find((option) => option.id === "method").required = true;
  }, "differs from shared record metadata");

  await expectSpecFailure("option accepted values differ from shared domain", pAdjustSpecPath, (spec) => {
    spec.contract.overloads[0].arguments.find((argument) => argument.id === "options")
      .options.find((option) => option.id === "method").acceptedValues.pop();
  }, "acceptedValues differ from the shared semantic type domain");

  await expectSpecFailure("unknown overload result type", "functions/models/glm.json", (spec) => {
    spec.contract.overloads.find((overload) => overload.id === "formula").resultType = "not-registered";
  }, "references unknown result type ID");

  // The parameterized shared type level-list (levels options, 1.46.0).
  const tTestLevels = (spec, overloadId) => spec.contract.overloads.find((overload) => overload.id === overloadId).arguments
    .find((argument) => argument.id === "options").options.find((option) => option.id === "levels");
  await expectSpecFailure("level-list meaning outside its domain", "functions/hypothesis-tests/t-test.json", (spec) => {
    tTestLevels(spec, "formula").keys[0].typeParameters.meaning = "nominal";
  }, 'typeParameters.meaning "nominal" is not one of binary, ordered, reference-first');

  await expectSpecFailure("binary level list without two values", "functions/models/glm.json", (spec) => {
    tTestLevels(spec, "matrix").keys[0].typeParameters.count = { min: 2 };
  }, "a binary level list has count 2");

  await expectSpecFailure("level-list values from an unknown input", "functions/hypothesis-tests/chisq-test.json", (spec) => {
    tTestLevels(spec, "factors").keys[0].typeParameters.valuesFrom = "z";
  }, "typeParameters.valuesFrom names no input");

  await expectSpecFailure("map of level lists without keys", "functions/hypothesis-tests/t-test.json", (spec) => {
    delete tTestLevels(spec, "formula").keys;
  }, "lists its keys");

  await expectFailure("level-list without its parameters", (doc) => {
    delete doc.types.find((type) => type.id === "level-list").parameters;
  }, "which declares no parameters", originalRegistry);
  await writeFile(registryPath, JSON.stringify(originalRegistry, null, 2) + "\n");

  // Provenance and pending markers written by scaffold.mjs.
  const scaffoldSpecPath = "functions/descriptive/weighted-mean.json";
  await expectSpecFailure("provenance names an absent field", scaffoldSpecPath, (spec) => {
    spec.semantics.provenance.hypotheses = "llm";
  }, 'provenance names absent field "hypotheses"');

  await expectSpecFailure("pending field holds an LLM value", scaffoldSpecPath, (spec) => {
    // (the LLM has filled details everywhere since A3, so the mutation marks the field pending again)
    spec.semantics.pending = [...new Set([...(spec.semantics.pending ?? []), "details"])];
    spec.semantics.details = ["Filled."];
    spec.semantics.provenance.details = "llm";
  }, 'field "details" is pending but has a llm value');

  await expectSpecFailure("fallback type without TypeScript text", "functions/hypothesis-tests/aov.json", (spec) => {
    delete spec.contract.overloads[0].arguments[0].tsType;
    spec.contract.overloads[0].arguments[0].type = "typescript-type";
  }, "uses the fallback type typescript-type without tsType");

  await expectSpecFailure("missing fuzz fixture", scaffoldSpecPath, (spec) => {
    spec.verification.fuzz[0].fixture = "test/fixtures/fuzz1351/absent.json";
  }, "verification file not found: test/fixtures/fuzz1351/absent.json");
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}

if (failures > 0) {
  process.stderr.write("rStats-CS bootstrap mutation tests failed (" + failures + ").\n");
  process.exitCode = 1;
} else {
  process.stdout.write("rStats-CS bootstrap mutation tests passed.\n");
}

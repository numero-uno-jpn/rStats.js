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
    process.execPath,
    [join(repoRoot, "scripts/rstats-cs/ajv-validate.mjs"), schema, data],
    { cwd: repoRoot, encoding: "utf8" },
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

    if (testCase.name === "common-types") {
      const missingElementType = JSON.parse(await readFile(validData, "utf8"));
      delete missingElementType.types.find((type) => type.id === "numeric-vector").elementType;
      const missingElementTypePath = join(temporaryDirectory, "common-types.missing-element-type.json");
      await writeFile(missingElementTypePath, JSON.stringify(missingElementType, null, 2) + "\n");
      const missingElementTypeResult = validate(schema, missingElementTypePath);
      if (missingElementTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a vector without elementType");
      } else {
        console.log("PASS common-types: rejects a numeric vector without its scalar elementType");
      }

      const invalidLength = JSON.parse(await readFile(validData, "utf8"));
      invalidLength.types.find((type) => type.id === "count-pair").length = 0;
      const invalidLengthPath = join(temporaryDirectory, "common-types.invalid-length.json");
      await writeFile(invalidLengthPath, JSON.stringify(invalidLength, null, 2) + "\n");
      const invalidLengthResult = validate(schema, invalidLengthPath);
      if (invalidLengthResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a non-positive fixed vector length");
      } else {
        console.log("PASS common-types: rejects non-positive fixed vector lengths");
      }

      const missingMapValueType = JSON.parse(await readFile(validData, "utf8"));
      delete missingMapValueType.types.find((type) => type.id === "formula-state-map").valueType;
      const missingMapValueTypePath = join(temporaryDirectory, "common-types.missing-map-value-type.json");
      await writeFile(missingMapValueTypePath, JSON.stringify(missingMapValueType, null, 2) + "\n");
      const missingMapValueTypeResult = validate(schema, missingMapValueTypePath);
      if (missingMapValueTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a map without valueType");
      } else {
        console.log("PASS common-types: rejects maps without valueType");
      }

      const invalidVectorItemType = JSON.parse(await readFile(validData, "utf8"));
      invalidVectorItemType.types.find((type) => type.id === "expression-argument-vector").itemType = 42;
      const invalidVectorItemTypePath = join(temporaryDirectory, "common-types.invalid-vector-item-type.json");
      await writeFile(invalidVectorItemTypePath, JSON.stringify(invalidVectorItemType, null, 2) + "\n");
      const invalidVectorItemTypeResult = validate(schema, invalidVectorItemTypePath);
      if (invalidVectorItemTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a non-string vector itemType");
      } else {
        console.log("PASS common-types: rejects non-string vector itemType");
      }

      const emptyRecordFields = JSON.parse(await readFile(validData, "utf8"));
      emptyRecordFields.types.find((type) => type.id === "p-adjust-options").fields = [];
      const emptyRecordFieldsPath = join(temporaryDirectory, "common-types.empty-record-fields.json");
      await writeFile(emptyRecordFieldsPath, JSON.stringify(emptyRecordFields, null, 2) + "\n");
      const emptyRecordFieldsResult = validate(schema, emptyRecordFieldsPath);
      if (emptyRecordFieldsResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted an empty record fields list");
      } else {
        console.log("PASS common-types: rejects empty record fields lists");
      }

      const missingRecordFieldType = JSON.parse(await readFile(validData, "utf8"));
      delete missingRecordFieldType.types.find((type) => type.id === "p-adjust-options").fields[0].type;
      const missingRecordFieldTypePath = join(temporaryDirectory, "common-types.missing-record-field-type.json");
      await writeFile(missingRecordFieldTypePath, JSON.stringify(missingRecordFieldType, null, 2) + "\n");
      const missingRecordFieldTypeResult = validate(schema, missingRecordFieldTypePath);
      if (missingRecordFieldTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a record field without a type");
      } else {
        console.log("PASS common-types: rejects record fields without a type reference");
      }

      const invalidRecordField = JSON.parse(await readFile(validData, "utf8"));
      invalidRecordField.types.find((type) => type.id === "p-adjust-options").fields[0].required = "no";
      const invalidRecordFieldPath = join(temporaryDirectory, "common-types.invalid-record-field.json");
      await writeFile(invalidRecordFieldPath, JSON.stringify(invalidRecordField, null, 2) + "\n");
      const invalidRecordFieldResult = validate(schema, invalidRecordFieldPath);
      if (invalidRecordFieldResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted a non-boolean record field required flag");
      } else {
        console.log("PASS common-types: rejects invalid record field metadata");
      }

      const misplacedFields = JSON.parse(await readFile(validData, "utf8"));
      misplacedFields.types.find((type) => type.id === "number").fields = [{ id: "x", type: "number", required: true }];
      const misplacedFieldsPath = join(temporaryDirectory, "common-types.misplaced-fields.json");
      await writeFile(misplacedFieldsPath, JSON.stringify(misplacedFields, null, 2) + "\n");
      const misplacedFieldsResult = validate(schema, misplacedFieldsPath);
      if (misplacedFieldsResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted fields on a scalar type");
      } else {
        console.log("PASS common-types: rejects record fields on non-record types");
      }

      const misplacedLength = JSON.parse(await readFile(validData, "utf8"));
      misplacedLength.types.find((type) => type.id === "number").length = 2;
      const misplacedLengthPath = join(temporaryDirectory, "common-types.misplaced-length.json");
      await writeFile(misplacedLengthPath, JSON.stringify(misplacedLength, null, 2) + "\n");
      const misplacedLengthResult = validate(schema, misplacedLengthPath);
      if (misplacedLengthResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted length on a scalar type");
      } else {
        console.log("PASS common-types: rejects fixed lengths on non-vector types");
      }

      const misplacedElementType = JSON.parse(await readFile(validData, "utf8"));
      misplacedElementType.types.find((type) => type.id === "number").elementType = "string";
      const misplacedElementTypePath = join(temporaryDirectory, "common-types.misplaced-element-type.json");
      await writeFile(misplacedElementTypePath, JSON.stringify(misplacedElementType, null, 2) + "\n");
      const misplacedElementTypeResult = validate(schema, misplacedElementTypePath);
      if (misplacedElementTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted elementType on a scalar");
      } else {
        console.log("PASS common-types: rejects elementType on non-vector/matrix types");
      }
    }

    if (testCase.name === "common-types") {
      const emptyAcceptedValues = JSON.parse(await readFile(validData, "utf8"));
      emptyAcceptedValues.types.find((type) => type.id === "alternative-hypothesis").acceptedValues = [];
      const emptyAcceptedValuesPath = join(temporaryDirectory, "common-types.empty-accepted-values.json");
      await writeFile(emptyAcceptedValuesPath, JSON.stringify(emptyAcceptedValues, null, 2) + "\n");
      const emptyAcceptedValuesResult = validate(schema, emptyAcceptedValuesPath);
      if (emptyAcceptedValuesResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted an empty semantic acceptedValues list");
      } else {
        console.log("PASS common-types: rejects empty semantic acceptedValues");
      }

      const misplacedAcceptedValues = JSON.parse(await readFile(validData, "utf8"));
      misplacedAcceptedValues.types.find((type) => type.id === "number").acceptedValues = ["1"];
      const misplacedAcceptedValuesPath = join(temporaryDirectory, "common-types.misplaced-accepted-values.json");
      await writeFile(misplacedAcceptedValuesPath, JSON.stringify(misplacedAcceptedValues, null, 2) + "\n");
      const misplacedAcceptedValuesResult = validate(schema, misplacedAcceptedValuesPath);
      if (misplacedAcceptedValuesResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted acceptedValues on a scalar type");
      } else {
        console.log("PASS common-types: rejects acceptedValues on non-semantic types");
      }

      const malformedVariants = JSON.parse(await readFile(validData, "utf8"));
      malformedVariants.types.find((type) => type.id === "numeric-input").variants = ["number"];
      const malformedVariantsPath = join(temporaryDirectory, "common-types.malformed-variants.json");
      await writeFile(malformedVariantsPath, JSON.stringify(malformedVariants, null, 2) + "\n");
      const malformedVariantsResult = validate(schema, malformedVariantsPath);
      if (malformedVariantsResult.status === 0) {
        failures += 1;
        console.error("FAIL common-types: schema accepted fewer than two semantic variants");
      } else {
        console.log("PASS common-types: rejects semantic variants with fewer than two members");
      }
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

      // the keys of a levels option (1.46.0): one of key / keysFrom, and level-list counts of at least 1
      const levelsOf = (doc) => doc.contract.overloads.find((overload) => overload.id === "formula").arguments
        .find((arg) => arg.id === "options").options.find((item) => item.id === "levels");
      for (const [label, mutate] of [
        ["a levels key with both key and keysFrom", (key) => { key.key = "g"; }],
        ["a levels key with neither key nor keysFrom", (key) => { delete key.keysFrom; }],
        ["a level-list count below 1", (key) => { key.typeParameters.count = { min: 0 }; }],
      ]) {
        const levelsDocument = JSON.parse(await readFile(validData, "utf8"));
        mutate(levelsOf(levelsDocument).keys[0]);
        const levelsPath = join(temporaryDirectory, "function.invalid-levels-key.json");
        await writeFile(levelsPath, JSON.stringify(levelsDocument, null, 2) + "\n");
        if (validate(schema, levelsPath).status === 0) {
          failures += 1;
          console.error(`FAIL function: schema accepted ${label}`);
        } else {
          console.log(`PASS function: rejects ${label}`);
        }
      }

      const invalidOverloadResultType = JSON.parse(await readFile(validData, "utf8"));
      invalidOverloadResultType.contract.overloads[0].resultType = 42;
      const invalidOverloadResultTypePath = join(temporaryDirectory, "function.invalid-overload-result-type.json");
      await writeFile(invalidOverloadResultTypePath, JSON.stringify(invalidOverloadResultType, null, 2) + "\n");
      const invalidOverloadResultTypeResult = validate(schema, invalidOverloadResultTypePath);
      if (invalidOverloadResultTypeResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted a non-string overload resultType");
      } else {
        console.log("PASS function: rejects non-string overload resultType");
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

      const invalidResultRequired = JSON.parse(await readFile(validData, "utf8"));
      invalidResultRequired.result.fields[0].required = "yes";
      const invalidResultRequiredPath = join(temporaryDirectory, "function.invalid-result-required.json");
      await writeFile(invalidResultRequiredPath, JSON.stringify(invalidResultRequired, null, 2) + "\n");
      const invalidResultRequiredResult = validate(schema, invalidResultRequiredPath);
      if (invalidResultRequiredResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted a non-boolean result-field required flag");
      } else {
        console.log("PASS function: rejects non-boolean result-field required flags");
      }

      const duplicateAcceptedValue = JSON.parse(await readFile(validData, "utf8"));
      const alternative = duplicateAcceptedValue.contract.overloads[0].arguments.find((arg) => arg.id === "options").options.find((option) => option.id === "alternative");
      alternative.acceptedValues.push(alternative.acceptedValues[0]);
      const duplicateAcceptedValuePath = join(temporaryDirectory, "function.duplicate-accepted-value.json");
      await writeFile(duplicateAcceptedValuePath, JSON.stringify(duplicateAcceptedValue, null, 2) + "\n");
      const duplicateAcceptedValueResult = validate(schema, duplicateAcceptedValuePath);
      if (duplicateAcceptedValueResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted duplicate acceptedValues");
      } else {
        console.log("PASS function: rejects duplicate acceptedValues");
      }

      const invalidErrorKind = JSON.parse(await readFile(validData, "utf8"));
      invalidErrorKind.errors.conditions[0].kind = "NotAnErrorClass";
      const invalidErrorKindPath = join(temporaryDirectory, "function.invalid-error-kind.json");
      await writeFile(invalidErrorKindPath, JSON.stringify(invalidErrorKind, null, 2) + "\n");
      const invalidErrorKindResult = validate(schema, invalidErrorKindPath);
      if (invalidErrorKindResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted an unsupported error condition kind");
      } else {
        console.log("PASS function: rejects unsupported error condition kinds");
      }

      const invalidVerification = JSON.parse(await readFile(validData, "utf8"));
      invalidVerification.verification = { tests: "test/ttest.test.ts" };
      const invalidVerificationPath = join(temporaryDirectory, "function.invalid-verification.json");
      await writeFile(invalidVerificationPath, JSON.stringify(invalidVerification, null, 2) + "\n");
      const invalidVerificationResult = validate(schema, invalidVerificationPath);
      if (invalidVerificationResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted a non-array verification category");
      } else {
        console.log("PASS function: rejects non-array verification categories");
      }

      const duplicateVerification = JSON.parse(await readFile(validData, "utf8"));
      duplicateVerification.verification = { tests: ["test/ttest.test.ts", "test/ttest.test.ts"] };
      const duplicateVerificationPath = join(temporaryDirectory, "function.duplicate-verification.json");
      await writeFile(duplicateVerificationPath, JSON.stringify(duplicateVerification, null, 2) + "\n");
      const duplicateVerificationResult = validate(schema, duplicateVerificationPath);
      if (duplicateVerificationResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted duplicate verification paths");
      } else {
        console.log("PASS function: rejects duplicate verification paths");
      }

      const unknownVerificationCategory = JSON.parse(await readFile(validData, "utf8"));
      unknownVerificationCategory.verification = { examples: ["test/ttest.test.ts"] };
      const unknownVerificationPath = join(temporaryDirectory, "function.unknown-verification-category.json");
      await writeFile(unknownVerificationPath, JSON.stringify(unknownVerificationCategory, null, 2) + "\n");
      const unknownVerificationResult = validate(schema, unknownVerificationPath);
      if (unknownVerificationResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted an unknown verification category");
      } else {
        console.log("PASS function: rejects unknown verification categories");
      }

      const overloadConstraint = JSON.parse(await readFile(validData, "utf8"));
      overloadConstraint.contract.overloads[0].constraints = [{
        kind: "range",
        expression: "value > 0",
        message: "Value must be positive.",
      }];
      const overloadConstraintPath = join(temporaryDirectory, "function.valid-overload-constraint.json");
      await writeFile(overloadConstraintPath, JSON.stringify(overloadConstraint, null, 2) + "\n");
      const overloadConstraintResult = validate(schema, overloadConstraintPath);
      if (overloadConstraintResult.status !== 0) {
        failures += 1;
        console.error("FAIL function: schema rejected a valid overload-level constraint");
      } else {
        console.log("PASS function: accepts valid overload-level constraints");
      }

      overloadConstraint.contract.overloads[0].constraints[0].__unexpected = true;
      const unknownConstraintPath = join(temporaryDirectory, "function.invalid-overload-constraint.json");
      await writeFile(unknownConstraintPath, JSON.stringify(overloadConstraint, null, 2) + "\n");
      const unknownConstraintResult = validate(schema, unknownConstraintPath);
      if (unknownConstraintResult.status === 0) {
        failures += 1;
        console.error("FAIL function: schema accepted an unknown overload-constraint property");
      } else {
        console.log("PASS function: rejects unknown overload-constraint properties");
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

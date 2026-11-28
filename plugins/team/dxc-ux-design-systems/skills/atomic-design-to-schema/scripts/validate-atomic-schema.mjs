#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';

function printHelp() {
  console.log(`Usage: validate-atomic-schema.mjs [--file <path> | --model <path>] [--sample] [--help]

Validate an Atomic Design content model JSON file against schemas/atomic-content-model.schema.json.`);
}

function getFlagValue(args, flag) {
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return { present: true, value: eq.slice(flag.length + 1) };
  const idx = args.indexOf(flag);
  if (idx === -1) return { present: false, value: null };
  const next = args[idx + 1];
  if (!next || next.startsWith('-')) return { present: true, value: '' };
  return { present: true, value: next };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const fileFlag = getFlagValue(args, '--file');
  const modelFlag = getFlagValue(args, '--model');
  if ((fileFlag.present && !fileFlag.value) || (modelFlag.present && !modelFlag.value)) {
    console.error(JSON.stringify({ ok: false, valid: false, error: 'Missing path argument for --file / --model' }, null, 2));
    process.exitCode = 1;
    return;
  }

  const modelRel =
    !args.includes('--sample') && (fileFlag.value || modelFlag.value)
      ? fileFlag.value || modelFlag.value
      : './plugins/team/dxc-ux-design-systems/skills/atomic-design-to-schema/assets/sample-atomic-model.json';

  const schemaPath = path.resolve(process.cwd(), './schemas/atomic-content-model.schema.json');
  const modelPath = path.resolve(process.cwd(), modelRel);

  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  const model = JSON.parse(await readFile(modelPath, 'utf8'));

  const errors = [];
  if (model.schemaVersion !== schema.properties.schemaVersion.const) {
    errors.push(`schemaVersion must equal '${schema.properties.schemaVersion.const}'`);
  }

  const allowedPlatforms = new Set(schema.properties.project.properties.targetPlatform.enum);
  if (!model.project || !model.project.name || !model.project.defaultLocale || !allowedPlatforms.has(model.project.targetPlatform)) {
    errors.push('Invalid project metadata or targetPlatform');
  }

  const entityDef = schema.properties.entities.items;
  const allowedLevels = new Set(entityDef.properties.atomicLevel.enum);
  const allowedFieldTypes = new Set(entityDef.properties.fields.items.properties.type.enum);
  const idRe = new RegExp(entityDef.properties.id.pattern);
  const keyRe = new RegExp(entityDef.properties.fields.items.properties.key.pattern);

  const entities = Array.isArray(model.entities) ? model.entities : [];
  if (entities.length === 0) errors.push('entities must contain at least 1 entry');

  const ids = new Set(entities.map((e) => e.id));
  for (const e of entities) {
    if (!idRe.test(e.id ?? '')) errors.push(`Invalid entity id '${e.id}'`);
    if (!allowedLevels.has(e.atomicLevel)) errors.push(`Invalid atomicLevel '${e.atomicLevel}' on '${e.id}'`);
    if (!Array.isArray(e.fields)) {
      errors.push(`Missing fields array on '${e.id}'`);
    } else {
      for (const f of e.fields) {
        if (!keyRe.test(f.key ?? '')) errors.push(`Invalid field key '${f.key}' on '${e.id}'`);
        if (!allowedFieldTypes.has(f.type)) errors.push(`Invalid field type '${f.type}' on '${e.id}.${f.key}'`);
      }
    }
    for (const ref of e.compositionRefs ?? []) {
      if (!ids.has(ref)) errors.push(`Unknown compositionRef '${ref}' on '${e.id}'`);
    }
  }

  const valid = errors.length === 0;
  console.log(
    JSON.stringify(
      {
        ok: valid,
        valid,
        componentCount: entities.length,
        errors,
      },
      null,
      2
    )
  );
  if (!valid) process.exitCode = 1;
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, valid: false, error: err.message }, null, 2));
  process.exitCode = 1;
});

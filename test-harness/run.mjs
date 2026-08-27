// Test harness. `npm test` runs every test-harness/tests/*.test.mjs. Each suite default-exports
// an async function receiving t = { assert, eq, close } and is judged by its recorded failures.
// Pure node, no dependencies — suites must stay runnable without npm install.

import { readdirSync } from 'node:fs';

const dir = new URL('./tests/', import.meta.url);
let totalPass = 0;
let totalFail = 0;

for (const f of readdirSync(dir)
  .filter((f) => f.endsWith('.test.mjs'))
  .sort()) {
  const t = {
    pass: 0,
    failures: [],
    assert(cond, msg) {
      cond ? this.pass++ : this.failures.push(msg);
    },
    eq(a, b, msg) {
      this.assert(a === b, `${msg} (got ${a}, want ${b})`);
    },
    close(a, b, eps, msg) {
      this.assert(Math.abs(a - b) <= eps, `${msg} (got ${a}, want ${b} ±${eps})`);
    },
  };
  try {
    const mod = await import(new URL(f, dir).href);
    await mod.default(t);
  } catch (e) {
    t.failures.push(`threw: ${e && e.stack ? e.stack : e}`);
  }
  totalPass += t.pass;
  totalFail += t.failures.length;
  const status = t.failures.length ? 'FAIL' : 'ok';
  console.log(`${status.padEnd(4)} ${f}  (${t.pass} pass, ${t.failures.length} fail)`);
  for (const m of t.failures.slice(0, 8)) console.log(`     - ${m}`);
  if (t.failures.length > 8) console.log(`     ... ${t.failures.length - 8} more`);
}

console.log(`\n${totalPass} assertions passed, ${totalFail} failed`);
process.exitCode = totalFail ? 1 : 0;

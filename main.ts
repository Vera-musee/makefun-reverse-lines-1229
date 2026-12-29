// Reverse the lines of the single *.in file in INPUT_DIR (default /input)
// and write them to the matching .out file in OUTPUT_DIR (default /output).
// Byte-level: lines are split on 0x0A only, every other byte (CR, BOM,
// invalid UTF-8, ...) stays inside its line untouched.
const fs = require("fs");
const path = require("path");

const inDir = process.env.INPUT_DIR || "/input";
const outDir = process.env.OUTPUT_DIR || "/output";

const inputs = fs.readdirSync(inDir).filter((name) => name.endsWith(".in")).sort();
if (inputs.length !== 1) {
  throw new Error(`expected exactly one .in file in ${inDir}, found ${inputs.length}`);
}
const srcName = inputs[0];
const data = fs.readFileSync(path.join(inDir, srcName));

// Collect line ranges [start, end) with indexOf, which scans in native
// code; a trailing LF ends the last line and adds no extra empty line,
// while a final line without LF still counts.
const ranges = [];
let start = 0;
for (;;) {
  const nl = data.indexOf(0x0a, start);
  if (nl === -1) break;
  ranges.push(start, nl);
  start = nl + 1;
}
if (start < data.length) {
  ranges.push(start, data.length);
}

// Output is the input bytes plus one LF if the last line lacked one:
// every line keeps its bytes and gains exactly one terminating LF.
const outLength = data.length === 0 || data[data.length - 1] === 0x0a
  ? data.length
  : data.length + 1;
const out = Buffer.alloc(outLength);
let pos = 0;
for (let i = ranges.length - 2; i >= 0; i -= 2) {
  const s = ranges[i];
  const e = ranges[i + 1];
  data.copy(out, pos, s, e);
  pos += e - s;
  out[pos++] = 0x0a;
}

fs.mkdirSync(outDir, { recursive: true });
const stem = srcName.slice(0, -".in".length);
fs.writeFileSync(path.join(outDir, stem + ".out"), out);

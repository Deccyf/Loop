// Tests for what the parts checker gained for Level 4 of the PC hardware course: firmware settings, a UPS, graphics memory,
// a 96 GB kit, and a CPU newer than the boards' firmware. Lists with no settings must read exactly as before.
// Run: node t_pc4.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-pc.js', 'utf8') + ';this.PC=LOOP_PC', c);
let pass = 0, fail = 0;
const run = code => c.PC.run(code);
function has(name, code, bit) { const r = run(code), got = r.screen + (r.err ? '\nERR ' + r.err : ''); if (got.indexOf(bit) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got: ' + JSON.stringify(got.slice(-400))); } }
function hasnt(name, code, bit) { const r = run(code), got = r.screen + (r.err ? '\nERR ' + r.err : ''); if (got.indexOf(bit) < 0) pass++; else { fail++; console.log('FAIL ' + name + ': should not show ' + JSON.stringify(bit)); } }
function k(name, rules, code, okay, msg) { const r = c.PC.check({ rules }, code); if (!!r.ok === okay && (!msg || String(r.msg || (r.res && r.res.err) || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify(r)); } }
const DEV = 'cpu: am5-8\nboard: am5-atx\nram: ddr5-64\nstorage: nvme-2000\npsu: 550\ncase: atx\ncooler: tower';
const OLD = 'cpu: am4-6\nboard: am4-matx\nram: ddr4-16\ngpu: entry\nstorage: sata-1000\npsu: 450\ncase: matx';
const GAME = 'cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-1000\npsu: 650\ncase: atx\ncooler: tower';

/* ── settings ── */
hasnt('no settings, no firmware section', DEV, 'Firmware settings');
has('memory at base speed', DEV + '\nexpo: off', 'Memory: runs at 4800 MT/s, not its rated 6000. Turn on EXPO: expo: on');
has('memory at rated speed', DEV + '\nexpo: on', 'Memory: runs at its rated 6000 MT/s (EXPO on)');
has('XMP on an Intel board', 'cpu: lga1700-6\nboard: lga1700-ddr5\nram: ddr5-16\nstorage: nvme-500\npsu: 450\ncase: atx\nxmp: on', 'rated 6000 MT/s (XMP on)');
has('DDR4 speeds', OLD + '\nexpo: off', 'runs at 2133 MT/s, not its rated 3200');
has('Windows 11 ready', DEV + '\ntpm: on\nsecureboot: on', 'Windows 11: ready (TPM 2.0 and Secure Boot on)');
has('Windows 11 without Secure Boot', DEV + '\ntpm: on', 'Windows 11: installs, but Secure Boot should be on (secureboot: on)');
has('Windows 11 with the TPM off', DEV + '\ntpm: off\nsecureboot: on', 'Windows 11: won’t install until the TPM is on (tpm: on)');
has('secure boot written with a space', DEV + '\nSecure Boot: enabled', 'Windows 11: ready');
has('virtualisation off by default', DEV + '\nexpo: on', 'Virtual machines: off. Turn on virtualisation (virtualisation: on)');
has('svm and vt-x are names for it', DEV + '\nvt-x: on', 'Virtual machines: ready (virtualisation on)');
has('a setting needs on or off', DEV + '\nexpo: maybe', 'ERR Line 8: a setting is on or off, such as expo: on');
has('the firmware is old or updated', DEV + '\nfirmware: shiny', 'ERR Line 8: the firmware is either old or updated');

/* ── a CPU newer than the firmware ── */
has('the newest CPU will not start on old firmware', DEV.replace('am5-8', 'am5-16'), '✘ This CPU is newer than the firmware the board left the factory with');
has('updated firmware', DEV.replace('am5-8', 'am5-16') + '\nfirmware: updated', '✔ The board’s firmware has been updated for this CPU');
hasnt('older CPUs need no update', DEV, 'firmware');
has('a socket mismatch is still the first thing said', 'cpu: am5-16\nboard: am4-matx', '✘ The CPU is AM5, and the board’s socket is AM4');

/* ── UPS ── */
has('the UPS catalogue', 'ups: ?', 'UPS options\n  ups-600      600 VA UPS, 360 W, £70');
has('a UPS that carries it', GAME + '\nups: ups-1000', '✔ The UPS can carry the PC flat out (about 400 W of its 600 W)');
has('a UPS too small', GAME + '\nups: ups-600', '✘ The PC draws about 400 W flat out, and the UPS gives 360 W');
has('two UPS lines', GAME + '\nups: ups-600\nups: ups-1000', 'There are two lines for ups');
has('the UPS is priced in', GAME + '\nups: ups-1000', 'Total £1415.');

/* ── graphics memory ── */
has('cards show their memory', 'gpu: ?', 'mid-range graphics card, 12 GB');
has('the 24 GB card', 'gpu: ?', 'ai-24        graphics card with 24 GB, for AI work, £1500');
has('it needs the newer plug', GAME.replace('gpu: mid', 'gpu: ai-24'), 'needs a 12V-2x6 plug');
has('96 GB kit', 'ram: ?', 'ddr5-96      96 GB DDR5 (2 x 48 GB), £280');

/* ── the judge ── */
k('vram short', { vram: 12 }, GAME.replace('gpu: mid', 'gpu: entry').replace('psu: 650', 'psu: 550'), false, 'this one has 8 GB');
k('vram enough', { vram: 12 }, GAME, true);
k('ups wanted', { ups: true }, GAME, false, 'Add a UPS');
k('expo wanted', { expo: true }, DEV, false, 'expo: on');
k('win11, TPM off', { win11: true }, DEV + '\ntpm: off\nsecureboot: on', false, 'tpm: on');
k('win11, no Secure Boot', { win11: true }, DEV, false, 'secureboot: on');
k('vm wanted', { vm: true }, DEV + '\nsvm: on', true);

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

// The RSI checklist shows drug doses per kg only, on the website (index.html) and the
// SharePoint copy (rsi-standalone.html). It must not work out a total dose from the weight
// entered (a patient-specific dose calculation is likely to make software a medical device
// under MHRA guidance v1.10g). Doses: ketamine 2 mg/kg or propofol 1.5 mg/kg,
// rocuronium 1.2 mg/kg, all drawn up at 10 mg/ml.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

for (const file of ['index.html', 'rsi-standalone.html']) {
    test(`${file}: loads with no script errors and shows per-kg doses`, async () => {
        const p = await openPage(file);
        assert.deepEqual(p.errors, []);
        assert.equal(await text(p, '#calc_agent'), '2 mg/kg');
        assert.equal(await text(p, '#vol_agent'), '(0.2 ml/kg of 10 mg/ml)');
        assert.equal(await text(p, '#calc_roc'), '1.2 mg/kg');
        assert.equal(await text(p, '#vol_roc'), '(0.12 ml/kg of 10 mg/ml)');
    });

    test(`${file}: entering a weight does not work out a total dose`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 80);
        assert.equal(await text(p, '#calc_agent'), '2 mg/kg');
        assert.equal(await text(p, '#calc_roc'), '1.2 mg/kg');
        const body = await p.textContent('body');
        assert.doesNotMatch(body, /\b160 ?mg\b/);
        assert.doesNotMatch(body, /\b96 ?mg\b/);
    });

    test(`${file}: switching to propofol shows 1.5 mg/kg and keeps rocuronium`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 70);
        await set(p, 'input[name="induction_agent"][value="Propofol"]', true);
        assert.match(await text(p, '#lbl_agent'), /Propofol/i);
        assert.equal(await text(p, '#calc_agent'), '1.5 mg/kg');
        assert.equal(await text(p, '#vol_agent'), '(0.15 ml/kg of 10 mg/ml)');
        assert.equal(await text(p, '#calc_roc'), '1.2 mg/kg');
        await set(p, 'input[name="induction_agent"][value="Ketamine"]', true);
        assert.equal(await text(p, '#calc_agent'), '2 mg/kg');
    });

    test(`${file}: the weight is still recorded in the note`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 80);
        const body = await p.textContent('body');
        assert.match(body, /Patient Weight: 80 kg/);
    });

    test(`${file}: tidal volume is not worked out from actual weight`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 120);
        assert.equal(await p.inputValue('#vent_tv'), '');
    });
}

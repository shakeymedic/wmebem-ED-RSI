// Checks the drug doses the RSI checklist works out from the weight entered, on the website
// (index.html) and the SharePoint copy (rsi-standalone.html). Doses are the ones on the
// tool's own labels: ketamine 2 mg/kg or propofol 1.5 mg/kg, rocuronium 1.2 mg/kg, all
// drawn up at 10 mg/ml.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

for (const file of ['index.html', 'rsi-standalone.html']) {
    test(`${file}: loads with no script errors and no doses until a weight is entered`, async () => {
        const p = await openPage(file);
        assert.deepEqual(p.errors, []);
        assert.equal(await text(p, '#calc_agent'), '- mg');
        assert.equal(await text(p, '#calc_roc'), '- mg');
    });

    test(`${file}: ketamine 2 mg/kg and rocuronium 1.2 mg/kg for 80 kg`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 80);
        assert.equal(await text(p, '#calc_agent'), '160 mg');
        assert.equal(await text(p, '#vol_agent'), '(16.0 ml @ 10mg/ml)');
        assert.equal(await text(p, '#calc_roc'), '96 mg');
        assert.equal(await text(p, '#vol_roc'), '(9.6 ml @ 10mg/ml)');
    });

    test(`${file}: switching to propofol gives 1.5 mg/kg and keeps rocuronium`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 70);
        await set(p, 'input[name="induction_agent"][value="Propofol"]', true);
        assert.match(await text(p, '#lbl_agent'), /Propofol \(1\.5mg\/kg\)/i);
        assert.equal(await text(p, '#calc_agent'), '105 mg');
        assert.equal(await text(p, '#vol_agent'), '(10.5 ml @ 10mg/ml)');
        assert.equal(await text(p, '#calc_roc'), '84 mg');
        await set(p, 'input[name="induction_agent"][value="Ketamine"]', true);
        assert.equal(await text(p, '#calc_agent'), '140 mg');
    });

    test(`${file}: doses round to the nearest mg`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 63.4);
        assert.equal(await text(p, '#calc_agent'), '127 mg'); // 126.8
        assert.equal(await text(p, '#calc_roc'), '76 mg'); // 76.08
    });

    test(`${file}: clearing the weight clears the doses`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 80);
        await set(p, '#weight', '');
        assert.equal(await text(p, '#calc_agent'), '- mg');
        assert.equal(await text(p, '#calc_roc'), '- mg');
    });

    test(`${file}: tidal volume is not worked out from actual weight`, async () => {
        const p = await openPage(file);
        await set(p, '#weight', 120);
        assert.equal(await p.inputValue('#vent_tv'), '');
    });
}

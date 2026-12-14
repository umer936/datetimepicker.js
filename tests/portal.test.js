const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const sourceFile = process.env.DTP_TEST_DIST ? 'dist/datetimepicker.min.js' : 'datetimepicker.js';
const source = fs.readFileSync(path.join(__dirname, '..', sourceFile), 'utf8');

function setup({ root = 'body', resizeObserver = true, anchorRect = null, ...options } = {}) {
    const dom = new JSDOM(`<!doctype html><div class="modal"><div class="ui-dialog"><div class="table-responsive-lg" style="overflow:auto">
        <table><tbody><tr><td><input id="picker"></td></tr></tbody></table>
    </div></div></div>`, { runScripts: 'outside-only' });
    const { window } = dom;
    window.eval(`${source}\nwindow.Picker = DateTimePicker;`);
    const input = window.document.querySelector('#picker');
    input.value = '-123:45:56.123456789';
    const portalRoot = root === 'body' ? window.document.body : window.document.querySelector(root);
    const frames = new Map();
    let frameId = 0;
    window.requestAnimationFrame = callback => { frames.set(++frameId, callback); return frameId; };
    window.cancelAnimationFrame = id => { frames.delete(id); };
    const flush = () => {
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach(callback => callback(0));
    };
    if (resizeObserver) {
        window.ResizeObserver = class {
            constructor(callback) { this.callback = callback; this.disconnected = false; this.elements = []; }
            observe(element) { this.elements.push(element); }
            disconnect() { this.disconnected = true; }
            fire() { this.callback(); }
        };
    }
    let viewportWidth = 800, viewportHeight = 600, popupHeight = 200, popupWidth = 260;
    let trigger = { left: 760, top: 550, bottom: 570 };
    Object.defineProperty(window.document.documentElement, 'clientWidth', { configurable: true, get: () => viewportWidth });
    Object.defineProperty(window.document.documentElement, 'clientHeight', { configurable: true, get: () => viewportHeight });
    input.getBoundingClientRect = () => ({ ...trigger, right: trigger.left + 20, width: 20, height: trigger.bottom - trigger.top });
    let anchor = null;
    if (anchorRect) {
        anchor = input.closest('td');
        anchor.getBoundingClientRect = () => anchorRect();
        options.anchorElement = anchor;
    }
    const picker = new window.Picker(input, {
        mode: 'input', timeOnly: true, duration: true, hourMax: 838,
        timeOnlyControl: 'slider', fractionalDigits: 6, ...options, appendTo: portalRoot,
    });
    const popup = picker.datetimePicker;
    const shownWidth = () => Math.min(popupWidth, parseFloat(popup.style.maxWidth) || Infinity);
    const shownHeight = () => Math.min(popupHeight, popup.style.maxHeight ? parseFloat(popup.style.maxHeight) : Infinity);
    popup.getBoundingClientRect = () => ({ width: shownWidth(), height: shownHeight() });
    Object.defineProperties(popup, {
        offsetWidth: { configurable: true, get: shownWidth },
        offsetHeight: { configurable: true, get: shownHeight },
        clientHeight: { configurable: true, get: shownHeight },
        scrollHeight: { configurable: true, get: () => popupHeight },
    });
    picker.container.getBoundingClientRect = () => ({
        left: parseFloat(picker.container.style.left) || 0,
        top: parseFloat(picker.container.style.top) || 0,
        width: shownWidth(), height: shownHeight(),
    });
    return {
        window, input, picker, portalRoot, popup, anchor, frames, flush,
        setTrigger: value => { trigger = value; },
        setViewport: (width, height) => { viewportWidth = width; viewportHeight = height; },
        setPopup: (width, height) => { popupWidth = width; popupHeight = height; },
    };
}

test('body portal escapes the scroller and flips, clamps, tracks and cleans up', () => {
    const { window, input, picker, portalRoot, popup, setTrigger, setViewport, flush } = setup();
    assert.equal(picker.container.parentElement, portalRoot);
    assert.equal(input.closest('.table-responsive-lg').contains(picker.container), false);
    assert.equal(picker.container.classList.contains('dtp-popup-portal'), true);
    input.click();
    assert.equal(picker.container.style.left, '532px');
    assert.equal(picker.container.style.top, '346px');
    assert.equal(picker.getTimeParts().hours, 123);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const hours = popup.querySelector('[data-dtp-unit="hours"]');
    hours.value = '837';
    hours.dispatchEvent(new window.Event('input', { bubbles: true }));
    hours.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.equal(picker.isPickerVisible(), true);
    assert.equal(input.value, '-837:45:56.123456');
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const observer = picker.portalResizeObserver;
    assert.deepEqual(observer.elements, [input, popup]);
    setTrigger({ left: 300, top: 100, bottom: 120 });
    input.closest('.table-responsive-lg').dispatchEvent(new window.Event('scroll'));
    assert.equal(picker.container.style.top, '346px');
    flush();
    assert.equal(picker.container.style.left, '300px');
    assert.equal(picker.container.style.top, '124px');
    setViewport(400, 300);
    setTrigger({ left: 350, top: 220, bottom: 240 });
    window.dispatchEvent(new window.Event('resize'));
    flush();
    assert.equal(picker.container.style.left, '132px');
    assert.equal(picker.container.style.top, '16px');
    window.document.body.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.equal(picker.isPickerVisible(), false);
    assert.equal(observer.disconnected, true);
    assert.equal(picker.boundPortalPosition, null);
    input.click();
    assert.equal(picker.getTimeParts().hours, 837);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const nextObserver = picker.portalResizeObserver;
    picker.destroy();
    assert.equal(nextObserver.disconnected, true);
    assert.equal(picker.portalAttachmentObserver, null);
    assert.equal(picker.container.isConnected, false);
    assert.equal(picker.boundPortalPosition, null);
    window.close();
});

test('portal caps an oversized popup locally and responds to resizing', () => {
    const { window, input, picker, popup, setTrigger, setPopup, flush } = setup();
    setTrigger({ left: 20, top: 200, bottom: 220 });
    setPopup(1000, 900);
    input.click();
    assert.equal(popup.style.maxWidth, '784px');
    assert.equal(popup.style.maxHeight, '368px');
    assert.equal(picker.container.style.left, '8px');
    assert.equal(picker.container.style.top, '224px');
    setPopup(260, 100);
    picker.portalResizeObserver.fire();
    flush();
    assert.equal(popup.style.maxHeight, '');
    assert.equal(picker.container.style.left, '20px');
    assert.equal(picker.container.style.top, '224px');
    picker.destroy();
    window.close();
});

test('portal corrects coordinates for a translated and scaled root', () => {
    const { window, input, picker, popup, setTrigger } = setup({ root: '.modal' });
    const scale = 2;
    const width = 130, height = 100;
    setTrigger({ left: 300, top: 200, bottom: 220 });
    popup.getBoundingClientRect = () => ({ width: width * scale, height: height * scale });
    Object.defineProperties(popup, {
        offsetWidth: { configurable: true, get: () => width },
        offsetHeight: { configurable: true, get: () => height },
        clientHeight: { configurable: true, get: () => height },
        scrollHeight: { configurable: true, get: () => height },
    });
    picker.container.getBoundingClientRect = () => ({
        left: 50 + (parseFloat(picker.container.style.left) || 0) * scale,
        top: 100 + (parseFloat(picker.container.style.top) || 0) * scale,
    });
    input.click();
    assert.equal(picker.container.style.left, '125px');
    assert.equal(picker.container.style.top, '62px');
    picker.destroy();
    window.close();
});

test('modal and dialog roots contain portal and detached input removes it', async () => {
    for (const root of ['.modal', '.ui-dialog']) {
        const { window, input, picker, portalRoot } = setup({ root });
        window.DateTimePickers.picker = picker;
        input.click();
        assert.equal(portalRoot.contains(picker.container), true);
        assert.equal(input.closest('.table-responsive-lg').contains(picker.container), false);
        input.remove();
        await new Promise(resolve => window.setTimeout(resolve, 0));
        assert.equal(picker.container.isConnected, false);
        assert.equal(picker.portalAttachmentObserver, null);
        assert.equal(picker.portalResizeObserver, null);
        assert.equal(window.DateTimePickers.picker, undefined);
        window.close();
    }
});

test('detaching a portal root or hiding a modal closes and cleans up appropriately', async () => {
    const modal = setup({ root: '.modal' });
    modal.input.click();
    modal.portalRoot.dispatchEvent(new modal.window.Event('hidden.bs.modal'));
    assert.equal(modal.picker.isPickerVisible(), false);
    assert.equal(modal.picker.portalResizeObserver, null);
    modal.input.click();
    modal.portalRoot.remove();
    await new Promise(resolve => modal.window.setTimeout(resolve, 0));
    assert.equal(modal.picker.container.isConnected, false);
    assert.equal(modal.picker.portalAttachmentObserver, null);
    modal.window.close();
});

test('detaching a trigger while closed removes the portal', async () => {
    const { window, input, picker } = setup();
    input.remove();
    await new Promise(resolve => window.setTimeout(resolve, 0));
    assert.equal(picker.container.isConnected, false);
    assert.equal(picker.portalAttachmentObserver, null);
    window.close();
});

test('content-size fallback repositions on calendar changes without ResizeObserver', async () => {
    const { window, input, picker, setTrigger, setPopup, flush } = setup({
        resizeObserver: false, timeOnly: false, duration: false, hourMax: 23, initialValue: '2025-01-02T03:04:05',
    });
    setTrigger({ left: 30, top: 350, bottom: 370 });
    input.click();
    assert.equal(picker.container.style.top, '374px');
    setPopup(260, 300);
    picker.datetimePicker.querySelector('#next-month').click();
    await new Promise(resolve => window.setTimeout(resolve, 0));
    flush();
    assert.equal(picker.container.style.top, '46px');
    assert.ok(picker.portalContentObserver);
    picker.destroy();
    assert.equal(picker.portalContentObserver, null);
    window.close();
});

test('inline and default popup placement do not use a portal', () => {
    const dom = new JSDOM('<div id="parent"><input id="picker"></div>', { runScripts: 'outside-only' });
    const { window } = dom;
    window.eval(`${source}\nwindow.Picker = DateTimePicker;`);
    const input = window.document.querySelector('#picker');
    const parent = input.parentElement;
    const inline = new window.Picker(input, { mode: 'inline', appendTo: window.document.body });
    assert.equal(inline.container.parentElement, parent);
    assert.equal(inline.container.classList.contains('dtp-popup-portal'), false);
    inline.destroy();
    const popup = new window.Picker(input, { mode: 'input' });
    assert.equal(popup.container.parentElement, parent);
    assert.equal(popup.container.classList.contains('dtp-popup-portal'), false);
    popup.destroy();
    const button = window.document.createElement('button');
    parent.appendChild(button);
    const buttonPicker = new window.Picker(button, { mode: 'button', appendTo: window.document.body });
    button.click();
    assert.equal(buttonPicker.container.parentElement, window.document.body);
    assert.equal(buttonPicker.isPickerVisible(), true);
    buttonPicker.destroy();
    window.close();
});

test('observer notifications coalesce into one frame and stable geometry is not rewritten', async () => {
    const { window, input, picker, popup, frames, flush, setTrigger, setPopup } = setup();
    setTrigger({ left: 20, top: 200, bottom: 220 });
    setPopup(1000, 900);
    input.click();
    assert.equal(popup.style.maxHeight, '368px');
    const records = [];
    const watcher = new window.MutationObserver(list => records.push(...list));
    watcher.observe(popup, { attributes: true, attributeFilter: ['style'] });
    watcher.observe(picker.container, { attributes: true, attributeFilter: ['style', 'data-dtp-placement'] });
    for (let frame = 0; frame < 30; frame++) {
        for (let i = 0; i < 5; i++) picker.portalResizeObserver.fire();
        input.closest('.table-responsive-lg').dispatchEvent(new window.Event('scroll'));
        window.dispatchEvent(new window.Event('resize'));
        assert.equal(frames.size, 1);
        await Promise.resolve();
        assert.equal(records.length, 0, 'observer callback wrote geometry synchronously');
        flush();
        await Promise.resolve();
    }
    assert.equal(records.length, 0, 'stable positioning rewrote geometry');
    assert.equal(popup.style.maxHeight, '368px');
    assert.equal(picker.getFractionalSeconds(), '123456789');
    picker.portalResizeObserver.fire();
    assert.equal(frames.size, 1);
    picker.closePicker();
    assert.equal(frames.size, 0);
    input.click();
    picker.portalResizeObserver.fire();
    picker.destroy();
    assert.equal(frames.size, 0);
    watcher.disconnect();
    window.close();
});

test('anchorElement and explicit placement position against the anchor and track it', () => {
    let rect = { left: 100, top: 300, bottom: 380 };
    const { window, input, picker, popup, anchor, flush, setPopup } = setup({
        placement: 'below', anchorRect: () => ({ ...rect, right: rect.left + 200, width: 200, height: rect.bottom - rect.top }),
    });
    setPopup(260, 300);
    input.click();
    assert.ok(picker.portalResizeObserver.elements.includes(anchor));
    // 208px below the anchor is usable, so explicit below stays below and scrolls locally.
    assert.equal(picker.container.dataset.dtpPlacement, 'below');
    assert.equal(picker.container.style.left, '100px');
    assert.equal(picker.container.style.top, '384px');
    assert.equal(popup.style.maxHeight, '208px');
    rect = { left: 100, top: 300, bottom: 460 };
    picker.portalResizeObserver.fire();
    flush();
    // Only 128px remain below, so it flips above the entire anchor without overlapping it.
    assert.equal(picker.container.dataset.dtpPlacement, 'above');
    assert.equal(picker.container.style.top, '8px');
    assert.equal(popup.style.maxHeight, '288px');
    assert.ok(8 + 288 <= rect.top - 4);
    picker.destroy();
    window.close();

    const auto = setup({ anchorRect: () => ({ left: 100, top: 300, bottom: 380, right: 300, width: 200, height: 80 }) });
    auto.setPopup(260, 260);
    auto.input.click();
    assert.equal(auto.picker.container.dataset.dtpPlacement, 'above');
    auto.picker.destroy();
    auto.window.close();

    const above = setup({ placement: 'above', anchorRect: () => ({ left: 100, top: 300, bottom: 380, right: 300, width: 200, height: 80 }) });
    above.setPopup(260, 100);
    above.input.click();
    assert.equal(above.picker.container.dataset.dtpPlacement, 'above');
    assert.equal(above.picker.container.style.top, '196px');
    above.anchor.replaceWith(above.window.document.createElement('td'));
    above.picker.destroy();
    above.window.close();
});

test('anchor detachment falls back to the trigger and invalid options are rejected', () => {
    const { window, input, picker, anchor, flush, setTrigger } = setup({
        anchorRect: () => ({ left: 100, top: 300, bottom: 380, right: 300, width: 200, height: 80 }),
    });
    setTrigger({ left: 40, top: 100, bottom: 120 });
    const row = anchor.parentElement;
    row.appendChild(input);
    input.click();
    assert.equal(picker.container.style.top, '384px');
    anchor.remove();
    window.dispatchEvent(new window.Event('resize'));
    flush();
    assert.equal(picker.container.style.left, '40px');
    assert.equal(picker.container.style.top, '124px');
    picker.destroy();
    const other = window.document.createElement('input');
    window.document.body.appendChild(other);
    assert.throws(() => new window.Picker(other, { mode: 'input', placement: 'left' }), /placement must be/);
    assert.throws(() => new window.Picker(other, { mode: 'input', anchorElement: '.cEdit' }), /anchorElement must be/);
    window.close();
});

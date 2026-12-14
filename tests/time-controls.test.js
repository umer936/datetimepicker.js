const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const sourceFile = process.env.DTP_TEST_DIST ? 'dist/datetimepicker.min.js' : 'datetimepicker.js';
const source = fs.readFileSync(path.join(__dirname, '..', sourceFile), 'utf8');

function setup(options = {}, value = '') {
    const dom = new JSDOM('<!doctype html><style>.host { position: absolute }</style><div class="host"><input id="picker"></div>', {
        runScripts: 'outside-only',
    });
    const { window } = dom;
    window.eval(`${source}\nwindow.Picker = DateTimePicker;`);
    const input = window.document.querySelector('#picker');
    input.value = value;
    const picker = new window.Picker(input, { mode: 'input', ...options });
    const unit = name => picker.container.querySelector(`[data-dtp-unit="${name}"]`);
    const change = (name, value, event = 'input') => {
        const element = unit(name);
        if (element.type === 'checkbox') element.checked = value;
        else element.value = value;
        element.dispatchEvent(new window.Event(event, { bubbles: true }));
    };
    return { dom, window, input, picker, unit, change };
}

function parts(value) {
    return JSON.parse(JSON.stringify(value));
}

test('duration controls retain sign, extended hours and microseconds through edits and reopening', () => {
    let seen;
    const { window, input, picker, unit, change } = setup({
        timeOnly: true, duration: true, hourMax: 838, fractionalDigits: 6,
        onTimePartsChange: value => { seen = parts(value); },
    }, '-123:45:06.123456');
    assert.equal(picker.container.querySelector('.dtp-nav-section'), null);
    assert.equal(picker.container.querySelector('#calendar'), null);
    assert.equal(picker.container.querySelector('#utc-toggle'), null);
    assert.equal(picker.getSelectedDate(), null);
    assert.deepEqual(parts(picker.getTimeParts()), {
        negative: true, hours: 123, minutes: 45, seconds: 6, fractionalSeconds: '123456000',
    });
    assert.equal(unit('hours').max, '838');
    assert.equal(input.value, '-123:45:06.123456');
    change('minutes', '12');
    change('milliseconds', '0');
    change('microseconds', '9');
    assert.equal(input.value, '-123:12:06.000009');
    assert.equal(seen.fractionalSeconds, '000009000');
    input.click();
    assert.equal(window.getComputedStyle(input.parentElement).position, 'absolute');
    assert.equal(input.parentElement.style.position, '');
    assert.equal(picker.getTimeParts().hours, 123);
    picker.closePicker();
    input.value = '-838:59:59.999999';
    input.click();
    assert.equal(picker.getTimeParts().hours, 838);
    assert.equal(picker.getTimeParts().fractionalSeconds, '999999000');
    assert.equal(input.value, '-838:59:59.999999');
    picker.closePicker();
    input.value = '839:00:00.000000';
    input.click();
    assert.equal(picker.getTimeParts().hours, 838);
    assert.equal(input.value, '839:00:00.000000');
    picker.destroy();
    assert.equal(picker.container.isConnected, false);
    input.click();
    assert.equal(picker.container.isConnected, false);
    window.close();
});

test('opt-in duration sliders preserve extended hours, sign and nine-digit fractions', () => {
    let seen, dateChanges = 0;
    const { window, input, picker, unit, change } = setup({
        timeOnly: true, duration: true, hourMax: 838, fractionalDigits: 6,
        timeOnlyControl: 'slider', showSliderValues: true,
        onTimePartsChange: value => { seen = parts(value); },
        onChange: () => { dateChanges++; },
    }, '-837:45:56.123456789');
    const value = name => picker.container.querySelector(`[data-dtp-value="${name}"]`).textContent;
    for (const name of ['hours', 'minutes', 'seconds']) assert.equal(unit(name).type, 'range');
    assert.equal(unit('hours').min, '0');
    assert.equal(unit('hours').max, '838');
    assert.equal(unit('hours').step, '1');
    assert.deepEqual(['hours', 'minutes', 'seconds'].map(value), ['837', '45', '56']);
    assert.equal(unit('negative').checked, true);
    change('hours', '838');
    change('minutes', '7');
    change('seconds', '8');
    assert.equal(input.value, '-838:07:08.123456');
    assert.equal(seen.fractionalSeconds, '123456789');
    assert.deepEqual(['hours', 'minutes', 'seconds'].map(value), ['838', '07', '08']);
    assert.equal(dateChanges, 0);
    input.click();
    picker.closePicker();
    input.click();
    assert.equal(picker.getTimeParts().negative, true);
    assert.equal(picker.getTimeParts().hours, 838);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    assert.equal(value('hours'), '838');
    picker.closePicker();
    input.value = '-123:05:06.654321987';
    input.click();
    assert.equal(picker.getTimeParts().hours, 123);
    assert.equal(picker.getFractionalSeconds(), '654321987');
    assert.deepEqual(['hours', 'minutes', 'seconds'].map(value), ['123', '05', '06']);
    change('negative', false, 'change');
    assert.equal(input.value, '123:05:06.654321');
    assert.equal(picker.getFractionalSeconds(), '654321987');
    window.close();
});

test('time-only control defaults and custom slider limits remain consistent', () => {
    const numeric = setup({ timeOnly: true }, '12:34:56');
    assert.equal(numeric.unit('hours').type, 'number');
    numeric.window.close();
    const { window, picker, unit, change } = setup({
        timeOnly: true, duration: true, timeOnlyControl: 'slider', showSliderValues: true,
        timeUnits: { hours: { min: 2, max: 98, step: 2 }, minutes: { min: 0, max: 50, step: 5 } },
    }, '12:10:56');
    assert.equal(unit('hours').min, '2');
    assert.equal(unit('hours').max, '98');
    assert.equal(unit('hours').step, '2');
    assert.equal(unit('minutes').step, '5');
    change('hours', '98');
    change('minutes', '50');
    assert.equal(picker.getTimeParts().hours, 98);
    assert.equal(picker.getTimeParts().minutes, 50);
    assert.equal(picker.container.querySelector('[data-dtp-value="hours"]').textContent, '98');
    assert.equal(picker.setTimeParts({ ...picker.getTimeParts(), hours: 2 }), true);
    assert.equal(unit('hours').value, '2');
    assert.equal(picker.container.querySelector('[data-dtp-value="hours"]').textContent, '02');
    const target = window.document.createElement('input');
    assert.throws(() => new window.Picker(target, { timeOnlyControl: 'invalid' }), /timeOnlyControl/);
    window.close();
});

test('time parts validation, unit steps, labels, precision and negative zero', () => {
    const { window, picker, input, unit, change } = setup({
        timeOnly: true, duration: true, hourMax: 99, fractionalDigits: 3,
        timeUnits: { hours: { min: 2, max: 98, step: 2 }, minutes: { min: 0, max: 50, step: 5 } },
        labels: { hours: 'Hours label', minutes: 'Minutes label', seconds: 'Seconds label', milliseconds: 'Millis label', negative: 'Sign label' },
    }, '-02:05:01.123');
    assert.equal(unit('hours').min, '2');
    assert.equal(unit('hours').max, '98');
    assert.equal(unit('hours').step, '2');
    assert.equal(unit('minutes').step, '5');
    assert.equal(unit('milliseconds').max, '999');
    assert.equal(unit('microseconds'), null);
    assert.match(picker.container.textContent, /Hours label/);
    assert.match(picker.container.textContent, /Millis label/);
    assert.match(picker.container.textContent, /Sign label/);
    change('hours', '3');
    assert.equal(picker.getTimeParts().hours, 2);
    assert.equal(picker.setTimeParts({ ...picker.getTimeParts(), hours: 100 }), false);
    assert.equal(picker.setTimeParts({ ...picker.getTimeParts(), minutes: 6 }), false);
    assert.equal(picker.getTimeParts().minutes, 5);
    change('negative', false, 'change');
    assert.equal(input.value, '02:05:01.123');
    window.close();

    const zero = setup({ timeOnly: true, duration: true, fractionalDigits: 0 }, '-00:00:00');
    assert.equal(zero.picker.getTimeParts().negative, true);
    assert.equal(zero.input.value, '-00:00:00');
    assert.equal(zero.unit('milliseconds'), null);
    zero.window.close();
});

test('time copy is lossless and incompatible target does not mutate', () => {
    const { window, picker } = setup({ timeOnly: true, duration: true, hourMax: 838, fractionalDigits: 6 }, '-123:45:06.123456789');
    const otherInput = window.document.createElement('input');
    otherInput.id = 'other';
    picker.triggerElement.parentElement.appendChild(otherInput);
    const other = new window.Picker(otherInput, { timeOnly: true, duration: true, hourMax: 838, fractionalDigits: 6 });
    window.DateTimePickers = { from: picker, to: other };
    assert.equal(window.copyDateTime('from', 'to'), true);
    assert.deepEqual(parts(other.getTimeParts()), parts(picker.getTimeParts()));
    assert.equal(other.getFractionalSeconds(), '123456789');
    const datePicker = new window.Picker(otherInput, {});
    window.DateTimePickers.to = datePicker;
    assert.equal(window.copyDateTime('from', 'to'), false);
    window.close();
});

test('normal datetime retains default Date callbacks and opt-in fractional controls', () => {
    let lastDate, lastFraction;
    const { window, picker, change, unit, input } = setup({
        defaultToUTC: true, sliders: ['hours', 'minutes', 'seconds'],
        fractionalDigits: 6, initialValue: '2026-01-02T03:04:05.123456789Z',
        onChange: (date, fraction) => { lastDate = date; lastFraction = fraction; },
    });
    assert.ok(lastDate instanceof window.Date);
    assert.equal(lastFraction, '123456789');
    assert.equal(unit('milliseconds').max, '999');
    assert.equal(unit('microseconds').max, '999');
    assert.equal(input.value, '2026-01-02T03:04:05.123456');
    change('hours', '4');
    assert.equal(lastFraction, '123456789');
    change('milliseconds', '0');
    change('microseconds', '7');
    assert.equal(lastFraction, '000007789');
    assert.equal(lastDate.getUTCMilliseconds(), 0);
    assert.equal(input.value, '2026-01-02T04:04:05.000007');
    const utc = picker.container.querySelector('#utc-toggle');
    utc.checked = false;
    utc.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(lastFraction, '000007789');
    picker.setDate('2026-01-03T04:05:06.654321987Z');
    assert.equal(lastFraction, '654321987');
    assert.equal(unit('milliseconds').value, '654');
    assert.equal(unit('microseconds').value, '321');
    window.close();
});

test('date-only and clock defaults remain separate, with no extended or negative clock values', () => {
    const date = setup({ dateOnly: true, defaultToUTC: true, initialValue: '2026-01-02T03:04:05Z' });
    assert.ok(date.picker.container.querySelector('#calendar'));
    assert.equal(date.picker.getSelectedDate().getUTCHours(), 0);
    date.window.close();
    const normal = setup({ defaultToUTC: true });
    assert.equal(normal.unit('hours').type, 'range');
    assert.equal(normal.unit('hours').max, '23');
    assert.equal(normal.picker.settings.onTimePartsChange, null);
    normal.window.close();
    const clock = setup({ timeOnly: true }, '12:34:56');
    assert.equal(clock.unit('negative'), null);
    assert.equal(clock.unit('hours').max, '23');
    assert.equal(clock.picker.setTimeParts({ ...clock.picker.getTimeParts(), negative: true }), false);
    assert.equal(clock.picker.setTimeParts({ ...clock.picker.getTimeParts(), hours: 24 }), false);
    clock.window.close();
});

test('fractional unit controls enforce every precision and retain hidden digits', () => {
    for (let digits = 0; digits <= 9; digits++) {
        const { window, picker, unit, change } = setup({
            defaultToUTC: true, fractionalDigits: digits,
            sliders: ['hours', 'minutes', 'seconds', 'nanoseconds'],
            initialValue: '2026-01-02T03:04:05.123456789Z',
        });
        const names = ['milliseconds', 'microseconds', 'nanosecondDigits'];
        for (let index = 0; index < names.length; index++) {
            const control = unit(names[index]);
            if (digits <= index * 3) {
                assert.equal(control, null, `${digits}: ${names[index]} absent`);
            } else {
                const step = 10 ** (3 - Math.min(3, digits - index * 3));
                assert.equal(Number(control.step), step);
                assert.equal(Number(control.max), 999 - 999 % step);
                assert.equal(Number(control.value) % step, 0);
                change(names[index], String(step));
                const fraction = picker.getFractionalSeconds();
                assert.equal(fraction.slice(index * 3, index * 3 + 3), String(step).padStart(3, '0'));
            }
        }
        assert.equal(unit('nanoseconds'), null);
        window.close();
    }
});

test('showFractionSliderValues controls fractional readouts without changing fraction output', () => {
    for (const show of [undefined, false]) {
        for (let digits = 1; digits <= 9; digits++) {
            const options = { defaultToUTC: true, fractionalDigits: digits, initialValue: '2026-01-02T03:04:05.123456789Z' };
            if (show !== undefined) options.showFractionSliderValues = show;
            const { window, input, picker, unit, change } = setup(options);
            const names = ['milliseconds', 'microseconds', 'nanosecondDigits'].slice(0, Math.ceil(digits / 3));
            for (const name of names) {
                const row = unit(name).closest('.dtp-slider-row');
                const readout = picker.container.querySelector(`[data-dtp-value="${name}"]`);
                assert.equal(readout === null, show === false, `${digits}: ${name} readout`);
                assert.equal(row.classList.contains('dtp-slider-row--no-value'), show === false);
            }
            assert.equal(picker.container.querySelector('[data-dtp-value="hours"]'), null);
            const last = names.length - 1;
            const step = Number(unit(names[last]).step);
            change(names[last], String(step * 2));
            const expected = String(step * 2).padStart(3, '0');
            assert.equal(picker.getFractionalSeconds().slice(last * 3, last * 3 + 3), expected);
            assert.equal(picker.getFractionalSeconds().slice(0, last * 3), '123456789'.slice(0, last * 3));
            assert.ok(input.value.includes(`.${(picker.getFractionalSeconds()).slice(0, digits)}`), input.value);
            const readout = picker.container.querySelector(`[data-dtp-value="${names[last]}"]`);
            if (show !== false) assert.equal(readout.textContent, expected);
            window.close();
        }
    }
});

test('calendar selection, copy and timezone retain nine digits with precision controls', () => {
    const { window, picker, change } = setup({
        defaultToUTC: true, fractionalDigits: 6, initialValue: '2026-01-02T03:04:05.123456789Z',
    });
    change('minutes', '10');
    const day = picker.container.querySelector('[data-date="2026-01-10"]');
    day.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const toggle = picker.container.querySelector('#utc-toggle');
    toggle.checked = false;
    toggle.dispatchEvent(new window.Event('change'));
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const otherInput = window.document.createElement('input');
    otherInput.id = 'other';
    picker.triggerElement.parentElement.appendChild(otherInput);
    const other = new window.Picker(otherInput, { fractionalDigits: 6 });
    window.DateTimePickers = { from: picker, to: other };
    assert.equal(window.copyDateTime('from', 'to'), true);
    assert.equal(other.getFractionalSeconds(), '123456789');
    window.close();
});

test('Now, Close and destroy handle time-only events and listeners', () => {
    const { window, input, picker, change } = setup({ timeOnly: true, duration: true, hourMax: 838, fractionalDigits: 6 }, '-123:45:06.123456');
    input.click();
    picker.container.querySelector('#now-button').click();
    assert.equal(picker.getTimeParts().negative, false);
    assert.ok(picker.getTimeParts().hours <= 23);
    assert.match(picker.getTimeParts().fractionalSeconds, /^\d{3}000000$/);
    change('hours', '100');
    picker.container.querySelector('#close-button').click();
    assert.equal(picker.isPickerVisible(), false);
    input.click();
    assert.equal(picker.isPickerVisible(), true);
    picker.destroy();
    input.click();
    assert.equal(picker.container.isConnected, false);
    window.close();
});

test('invalid initial time is not overwritten or reported as a successful change', () => {
    let changes = 0;
    const { window, input, picker, change } = setup({
        timeOnly: true, duration: true, hourMax: 838,
        onTimePartsChange: () => { changes++; },
    }, '900:00:00');
    assert.equal(input.value, '900:00:00');
    assert.equal(changes, 0);
    input.click();
    assert.equal(input.value, '900:00:00');
    change('hours', '10');
    assert.equal(input.value, '10:00:00');
    assert.equal(changes, 1);
    window.close();
});

test('positive sign parses and localized labels do not include digits', () => {
    const { window, picker, input } = setup({
        timeOnly: true, language: 'ar', fractionalDigits: 3,
    }, '+12:34:56.123');
    assert.equal(input.value, '12:34:56.123');
    assert.equal(picker.getTimeParts().negative, false);
    assert.doesNotMatch(picker.getSliderLabel('hours'), /\p{Number}/u);
    window.close();
});

test('opt-in clock readouts follow slider input, setDate and typed input reopening', () => {
    const { window, picker, input, change } = setup({
        defaultToUTC: true, showSliderValues: true, sliders: ['hours', 'minutes', 'seconds'],
        fractionalDigits: 6, initialValue: '2026-01-02T03:04:05.123456789Z',
    });
    const value = unit => picker.container.querySelector(`[data-dtp-value="${unit}"]`).textContent;
    assert.deepEqual(['hours', 'minutes', 'seconds', 'milliseconds', 'microseconds'].map(value),
        ['03', '04', '05', '123', '456']);
    change('minutes', '9');
    change('seconds', '12');
    assert.deepEqual([value('minutes'), value('seconds')], ['09', '12']);
    picker.setDate('2026-01-03T08:30:45.654321987Z');
    assert.deepEqual(['hours', 'minutes', 'seconds', 'milliseconds', 'microseconds'].map(value),
        ['08', '30', '45', '654', '321']);
    input.value = '2026-01-04T07:06:05.111222333Z';
    input.click();
    assert.deepEqual(['hours', 'minutes', 'seconds', 'milliseconds', 'microseconds'].map(value),
        ['07', '06', '05', '111', '222']);
    assert.equal(picker.getFractionalSeconds(), '111222333');
    window.close();
    const defaults = setup();
    assert.equal(defaults.picker.container.querySelector('[data-dtp-value="hours"]'), null);
    defaults.window.close();
});

test('timezone selection changes only offset metadata and preserves wall time and nanoseconds', () => {
    let callbackOffset, timezoneCallbacks = 0, dateCallbacks = 0;
    const { window, picker, input, unit, change } = setup({
        defaultToUTC: true, showTimezoneSelect: true, fractionalDigits: 6,
        initialValue: '2026-01-02T03:04:05.123456789Z',
        onChange: () => { dateCallbacks++; },
        onTimezoneChange: value => { callbackOffset = value; timezoneCallbacks++; },
    });
    const timezone = unit('timezone');
    assert.equal(timezone.options.length, 105);
    assert.equal(timezone.options[0].textContent, 'UTC-12:00');
    assert.equal(timezone.options[104].textContent, 'UTC+14:00');
    assert.ok([...timezone.options].some(option => option.value === '345' && option.textContent === 'UTC+05:45'));
    assert.equal(picker.getTimezoneOffset(), 0);
    assert.equal(timezoneCallbacks, 0);
    const date = picker.getSelectedDate().getTime();
    const displayed = input.value;
    const changesBefore = dateCallbacks;
    change('timezone', '345', 'change');
    assert.equal(callbackOffset, 345);
    assert.equal(picker.getTimezoneOffset(), 345);
    assert.equal(picker.getSelectedDate().getTime(), date);
    assert.equal(input.value, displayed);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    assert.equal(dateCallbacks, changesBefore);
    assert.equal(picker.setTimezoneOffset(-210), true);
    assert.equal(picker.setTimezoneOffset(-210), true);
    assert.equal(timezoneCallbacks, 2);
    assert.equal(timezone.value, '-210');
    assert.equal(picker.setTimezoneOffset(17), false);
    assert.equal(picker.getTimezoneOffset(), -210);
    input.click();
    picker.closePicker();
    input.click();
    assert.equal(timezone.value, '-210');
    const utc = picker.container.querySelector('#utc-toggle');
    utc.checked = false;
    utc.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(picker.getSelectedDate().getTime(), date);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    assert.equal(picker.getTimezoneOffset(), -210);
    assert.equal(picker.setDate('2026-02-02T03:04:05.654321987Z'), true);
    assert.equal(picker.getTimezoneOffset(), -210);
    assert.equal(picker.getFractionalSeconds(), '654321987');
    change('hours', '10');
    assert.equal(picker.getTimezoneOffset(), -210);
    assert.equal(picker.getFractionalSeconds(), '654321987');
    const day = picker.container.querySelector('[data-date="2026-02-10"]');
    day.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.equal(picker.getTimezoneOffset(), -210);
    assert.equal(picker.getFractionalSeconds(), '654321987');
    window.close();
});

test('custom offset lists, localized label and mode exclusions are enforced', () => {
    const { window, picker, unit, change } = setup({
        showTimezoneSelect: true, timezoneOffsets: [-720, -90, 17, 345, 840], timezoneOffset: 17,
        labels: { timezone: 'Custom zone' },
    });
    const timezone = unit('timezone');
    assert.deepEqual([...timezone.options].map(option => option.value), ['-720', '-90', '17', '345', '840']);
    assert.equal(timezone.options[2].textContent, 'UTC+00:17');
    assert.match(picker.container.textContent, /Custom zone/);
    assert.equal(picker.getTimezoneOffset(), 17);
    change('timezone', '345', 'change');
    assert.equal(picker.getTimezoneOffset(), 345);
    const Input = window.document.createElement('input');
    window.document.body.appendChild(Input);
    for (const options of [
        { timezoneOffsets: [60] },
        { timezoneOffsets: [-721, 0] },
        { timezoneOffsets: [0, 0] },
        { timezoneOffsets: [0, 1.5] },
        { timezoneOffsets: [] },
    ]) {
        assert.throws(() => new window.Picker(Input, { ...options, showTimezoneSelect: true }), /invalid timezone offsets/);
    }
    window.close();
    for (const options of [{}, { dateOnly: true }, { timeOnly: true }, { timeOnly: true, duration: true }]) {
        const instance = setup({ ...options, showTimezoneSelect: !!(options.dateOnly || options.timeOnly) });
        assert.equal(instance.unit('timezone'), null);
        assert.equal(instance.picker.getTimezoneOffset(), null);
        assert.equal(instance.picker.getZonedDate(), null);
        assert.equal(instance.picker.setTimezoneOffset(0), false);
        instance.window.close();
    }
    const localized = setup({ showTimezoneSelect: true, language: 'es' });
    assert.match(localized.picker.container.textContent, /Zona horaria/);
    localized.window.close();
    const unusual = setup({ showTimezoneSelect: true, timezoneOffset: 17 });
    assert.equal(unusual.unit('timezone').value, '17');
    assert.equal(unusual.unit('timezone').selectedOptions[0].textContent, 'UTC+00:17');
    unusual.window.close();
});

test('zoned Date interprets displayed wall clock using selected offset without losing fraction state', () => {
    const { window, picker } = setup({
        defaultToUTC: true, showTimezoneSelect: true, fractionalDigits: 9,
        initialValue: '2026-01-02T03:04:05.123456789Z',
    });
    const original = picker.getSelectedDate().getTime();
    assert.equal(picker.setTimezoneOffset(330), true);
    assert.equal(picker.getZonedDate().toISOString(), '2026-01-01T21:34:05.123Z');
    assert.equal(picker.setTimezoneOffset(-210), true);
    assert.equal(picker.getZonedDate().toISOString(), '2026-01-02T06:34:05.123Z');
    assert.equal(picker.setTimezoneOffset(840), true);
    assert.equal(picker.getZonedDate().toISOString(), '2026-01-01T13:04:05.123Z');
    assert.equal(picker.getSelectedDate().getTime(), original);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const utc = picker.container.querySelector('#utc-toggle');
    utc.checked = false;
    utc.dispatchEvent(new window.Event('change', { bubbles: true }));
    const local = picker.getSelectedDate();
    const expected = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate(),
        local.getHours(), local.getMinutes(), local.getSeconds(), local.getMilliseconds()) - 840 * 60000;
    assert.equal(picker.getZonedDate().getTime(), expected);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    window.close();
});

test('zoned Date preserves years before 100', () => {
    const { window, picker } = setup({
        defaultToUTC: true, showTimezoneSelect: true, initialValue: '0099-01-02T03:04:05.123Z',
    });
    assert.equal(picker.setTimezoneOffset(330), true);
    assert.equal(picker.getZonedDate().toISOString(), '0099-01-01T21:34:05.123Z');
    window.close();
});

test('picker stays open after a redrawn day click and closes only on outside clicks', () => {
    for (const portal of [false, true]) {
        for (const dateOnly of [false, true]) {
            const dom = new JSDOM('<!doctype html><div class="host"><input id="a"><input id="b"></div><p id="outside">x</p>', { runScripts: 'outside-only' });
            const { window } = dom;
            window.eval(`${source}\nwindow.Picker = DateTimePicker;`);
            const doc = window.document;
            const [a, b] = [doc.querySelector('#a'), doc.querySelector('#b')];
            a.value = dateOnly ? '2025-01-02' : '2025-01-02 03:04:05.123456';
            const options = { mode: 'input', dateOnly, fractionalDigits: dateOnly ? 0 : 6, showFractionSliderValues: false };
            if (portal) options.appendTo = doc.body;
            const first = new window.Picker(a, options);
            const second = new window.Picker(b, { mode: 'input', ...(portal ? { appendTo: doc.body } : {}) });
            const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
            const label = `${portal ? 'portal' : 'in-flow'} ${dateOnly ? 'date-only' : 'datetime'}`;
            click(a);
            assert.equal(first.isPickerVisible(), true, label);
            const day = first.calendar.querySelector('.day-cell[data-date="2025-01-15"]');
            click(day);
            assert.equal(day.isConnected, false, `${label}: calendar was redrawn`);
            assert.equal(first.isPickerVisible(), true, `${label}: day click keeps picker open`);
            assert.ok(a.value.startsWith('2025-01-15'), a.value);
            if (!dateOnly) {
                const hours = first.container.querySelector('[data-dtp-unit="hours"]');
                hours.value = '7';
                hours.dispatchEvent(new window.Event('input', { bubbles: true }));
                click(hours);
                assert.equal(first.isPickerVisible(), true);
                assert.equal(a.value, '2025-01-15 07:04:05.123456');
                assert.equal(first.getFractionalSeconds(), '123456000');
            }
            const next = first.calendar.querySelector('.day-cell[data-date="2025-01-16"]');
            next.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
            assert.ok(a.value.startsWith('2025-01-16'), `${label}: keyboard selection`);
            click(first.calendar.querySelector('.day-cell[data-date="2025-01-17"]'));
            assert.equal(first.isPickerVisible(), true);
            click(b);
            assert.equal(first.isPickerVisible(), false, `${label}: another picker trigger closes`);
            assert.equal(second.isPickerVisible(), true);
            click(a);
            assert.equal(second.isPickerVisible(), false);
            assert.equal(first.isPickerVisible(), true);
            const detached = doc.createElement('span');
            doc.querySelector('#outside').appendChild(detached);
            detached.addEventListener('click', () => detached.remove());
            click(detached);
            assert.equal(first.isPickerVisible(), false, `${label}: detached outside target still closes`);
            click(a);
            click(doc.querySelector('#outside'));
            assert.equal(first.isPickerVisible(), false, `${label}: outside click closes`);
            first.destroy();
            second.destroy();
            window.close();
        }
    }
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

class Input {
    constructor(value = '') {
        this.value = value;
    }

    dispatchEvent() {}
}

const window = {};
const context = vm.createContext({
    Date, Intl, console, window, HTMLInputElement: Input,
    document: { getElementById: () => null },
    Event: class {},
});
const sourceFile = process.env.DTP_TEST_DIST ? 'dist/datetimepicker.min.js' : 'datetimepicker.js';
const source = fs.readFileSync(path.join(__dirname, '..', sourceFile), 'utf8');
const DateTimePicker = vm.runInContext(`${source}\nDateTimePicker`, context);

class TestPicker extends DateTimePicker {
    prepareConstraints() {}
    prepareMarkers() {}
    populateYearDropdown() {}
    syncDropdownsToSelected() {}
    renderCalendar() {}
    updateUtcToggleLabel() {}

    init() {
        this.utcToggle = { checked: this.settings.defaultToUTC };
        for (const unit of ['hours', 'minutes', 'seconds', 'nanoseconds']) {
            this[`${unit}Slider`] = this.settings.sliders.includes(unit) ? { value: '0' } : null;
        }
        this.syncSlidersFromDate();
        this.updateSelectedDatetime();
    }
}

const options = {
    defaultToUTC: true,
    sliders: ['hours', 'minutes', 'seconds', 'nanoseconds'],
};

test('preserves fractional input and reports it alongside a millisecond Date', () => {
    let change;
    const picker = new TestPicker({}, {
        ...options,
        initialValue: '2026-01-02T03:04:05.001002003Z',
        onChange: (date, fraction) => { change = [date, fraction]; },
    });
    assert.equal(picker.getFractionalSeconds(), '001002003');
    assert.equal(picker.nanosecondsSlider.value, 1002003);
    assert.equal(change[0].toISOString(), '2026-01-02T03:04:05.001Z');
    assert.equal(change[1], '001002003');

    picker.nanosecondsSlider.value = '999999999';
    picker.handleSliderInput('nanoseconds');
    assert.equal(picker.getFractionalSeconds(), '999999999');
    assert.equal(picker.getSelectedDate().getUTCMilliseconds(), 999);
    picker.minutesSlider.value = '12';
    picker.handleSliderInput('minutes');
    picker.setSelectedYMD(2027, 0, 3);
    picker.syncSlidersFromDate();
    picker.utcToggle.checked = false;
    picker.syncSlidersFromDate();
    picker.updateSelectedDatetime();
    assert.equal(picker.getFractionalSeconds(), '999999999');
    assert.equal(change[1], '999999999');
});

test('setDate replaces precision, validates explicit precision, and does not mutate on failure', () => {
    const picker = new TestPicker({}, { ...options, initialValue: '2026-01-02T03:04:05.123456Z' });
    assert.equal(picker.getFractionalSeconds(), '123456000');
    assert.equal(picker.setDate('2026-01-02 03:04:05.000001'), true);
    assert.equal(picker.getFractionalSeconds(), '000001000');
    assert.equal(picker.setDate('2026-01-02T03:04:05.123456789+02:00'), true);
    assert.equal(picker.getFractionalSeconds(), '123456789');
    const date = picker.getSelectedDate();
    assert.equal(picker.setDate(date, '123000001'), true);
    assert.equal(picker.getFractionalSeconds(), '123000001');
    assert.equal(picker.setDate(date, '124000000'), false);
    assert.equal(picker.setDate(date, '1234'), false);
    assert.equal(picker.setDate('invalid'), false);
    assert.equal(picker.getFractionalSeconds(), '123000001');
    assert.equal(picker.setDate(date), true);
    assert.equal(picker.getFractionalSeconds(), '123000000');
});

test('input reopening preserves generated output but accepts externally changed input', () => {
    const input = new Input('2026-01-02T03:04:05.123456789Z');
    const picker = new TestPicker(input, { ...options, mode: 'input' });
    picker.syncFromInputValue();
    assert.equal(picker.getFractionalSeconds(), '123456789');
    input.value = '2026-01-02T04:05:06.000000001Z';
    picker.syncFromInputValue();
    assert.equal(picker.getFractionalSeconds(), '000000001');
    input.value = '2026-01-02T04:05:06Z';
    picker.syncFromInputValue();
    assert.equal(picker.getFractionalSeconds(), '000000000');
});

test('copy and date-only operations keep fractional state consistent', () => {
    const from = new TestPicker({}, { ...options, initialValue: '2026-01-02T03:04:05.456789123Z' });
    const to = new TestPicker({}, options);
    window.DateTimePickers.from = from;
    window.DateTimePickers.to = to;
    assert.equal(window.copyDateTime('from', 'to'), true);
    assert.equal(to.getSelectedDate().getTime(), from.getSelectedDate().getTime());
    assert.equal(to.getFractionalSeconds(), '456789123');
    const dateOnly = new TestPicker({}, { ...options, dateOnly: true, initialValue: '2026-01-02T03:04:05.456789123Z' });
    assert.equal(dateOnly.getFractionalSeconds(), '000000000');
    dateOnly.setDate('2026-01-03T03:04:05.123456789Z');
    assert.equal(dateOnly.getFractionalSeconds(), '000000000');
});

test('calendar selection preserves the fraction even without a nanoseconds slider', () => {
    let selection;
    const picker = new TestPicker({}, {
        ...options,
        sliders: ['hours', 'minutes', 'seconds'],
        initialValue: '2026-01-02T03:04:05.123456789Z',
        onSelect: (date, fraction) => { selection = [date, fraction]; },
    });
    const cell = {
        dataset: { date: '2026-01-10' },
        classList: { contains: () => false },
    };
    picker.handleDateSelection({ target: { closest: () => cell } });
    assert.equal(selection[0].toISOString(), '2026-01-10T03:04:05.123Z');
    assert.equal(selection[1], '123456789');
    assert.equal(picker.getFractionalSeconds(), '123456789');
});

test('now preserves the fraction for date-only movement or replaces it with milliseconds', () => {
    const picker = new TestPicker({}, { ...options, initialValue: '2026-01-02T03:04:05.123456789Z' });
    picker.setToNow();
    assert.equal(picker.getFractionalSeconds(), '123456789');
    picker.settings.nowSetsTime = true;
    picker.setToNow();
    assert.equal(picker.getFractionalSeconds(), String(picker.getSelectedDate().getMilliseconds()).padStart(3, '0') + '000000');
});

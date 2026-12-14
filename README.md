# DateTimePicker

A flexible, dependency-free JavaScript date/time picker with inline, input and button modes. It provides a calendar with optional Day of Year (DOY) display, date-only and time-only modes, time sliders or numeric inputs, and a UTC/local toggle. Optional features include exact fractional seconds (up to nine digits, kept as strings because JavaScript `Date` stores only milliseconds), signed time-only durations with hours beyond 23, and fixed-offset timezone metadata that is reported alongside the selected value without converting it.

Contributions and improvements are welcome.

**TRY ME: https://umer936.github.io/datetimepicker.js/**

## Quick Start

Copy/paste this and you are done:

```html
<!-- 1) Optional Bootstrap -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.3/css/bootstrap.min.css">

<!-- 2) DateTimePicker CSS/JS (latest published npm release) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/datetimepicker.js@latest/dist/datetimepicker.min.css">
<script src="https://cdn.jsdelivr.net/npm/datetimepicker.js@latest/dist/datetimepicker.min.js"></script>

<!-- 3) Target element -->
<input id="demo-picker" class="form-control" placeholder="Pick a date/time">

<!-- 4) Initialize -->
<script>
  new DateTimePicker(document.getElementById('demo-picker'), {
    mode: 'input',
    useBootstrap: true,
    showUtcToggle: true
  });
</script>
```

For production stability, replace `@latest` with a pinned version (example: `@1.2.0`).

### Quick Start (npm / Bundler)

Use this if your app is built with Vite, Webpack, Parcel, etc.:

```powershell
npm install datetimepicker.js
```

```javascript
import 'datetimepicker.js/dist/datetimepicker.min.css';
import DateTimePicker from 'datetimepicker.js/dist/datetimepicker.min.js';

const el = document.getElementById('demo-picker');
new DateTimePicker(el, {
  mode: 'input',
  useBootstrap: true,
  showUtcToggle: true
});
```

If your bundler does not support default import from the minified file, include via a script tag (CDN quick start above) or load the file as a side-effect and use the global `DateTimePicker`.

## Features

- **Inline, input, or button-based modes** to suit your needs.
- **Date-only mode** for calendar-only selection with `YYYY-MM-DD` output.
- **Day of Year (DOY)** toggle for showing the day of the year instead of the date.
- **Time Sliders** for setting hours, minutes, seconds, and nanoseconds.
- **Optional slider value labels** when you want the numeric value shown next to each slider.
- **UTC/local time** toggle to switch between UTC and local time formats.
- **Bootstrap 5 styling** support for easy integration with Bootstrap-based UIs.
- **Multi-language support** based on JavaScript's `Intl` object.
## Inspiration

This DateTimePicker library is inspired by many JS libraries that have come before, including:

- **[Trent Richardson's Timepicker](https://trentrichardson.com/examples/timepicker/)**: jQuery UI timepicker with sliders
- **[Flatpickr](https://flatpickr.js.org/)**
- **[Ant Design (Antd)](https://ant.design/components/time-picker)**

## Installation

Use one of these:

- CDN: use the **Quick Start** snippet above.
- Bundler: use **Quick Start (npm / Bundler)** above.
- Local files: include `datetimepicker.js` and `datetimepicker.css` directly in your project.

### CDN Release Flow (Maintainer)

If you are publishing new versions of this library, use this flow:

> GitHub releases are the source of truth for versions.
>
> When you publish a GitHub release named `vX.Y.Z`, CI syncs `package.json` to that tag and publishes the same version to npm using [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) (GitHub OIDC; no npm token is stored).

1. Prepare the release commit and tag:

```powershell
npm install
npm run build
git add dist datetimepicker.js datetimepicker.css README.md package.json
git commit -m "Release vX.Y.Z"
git tag vX.Y.Z
git push origin main
git push origin vX.Y.Z
```

2. Configure npm trusted publishing once (npmjs.com → `datetimepicker.js` → Settings → Trusted publishing):

   - Publisher: GitHub Actions
   - Organization or user: `umer936`; repository: `datetimepicker.js`
   - Workflow filename: `build.yml`; environment: none
   - Allow direct `npm publish`
   - A new trusted publisher must complete its first successful publish within 2 days.

3. Publish flow:

   - Create/publish the GitHub release for tag `vX.Y.Z`.
   - CI reads `vX.Y.Z`, updates `package.json` to `X.Y.Z` during the release job, builds and tests, then publishes only if that exact version does not already exist on npm. Registry or network errors during that check fail the job rather than skipping or publishing.

4. (Optional) publish to npm manually:

```powershell
npm login
npm publish --access public
```

5. CDN endpoints:
   - jsDelivr (GitHub tag):
     - `https://cdn.jsdelivr.net/gh/umer936/datetimepicker.js@vX.Y.Z/dist/datetimepicker.min.js`
     - `https://cdn.jsdelivr.net/gh/umer936/datetimepicker.js@vX.Y.Z/dist/datetimepicker.min.css`
   - jsDelivr (npm):
     - `https://cdn.jsdelivr.net/npm/datetimepicker.js@X.Y.Z/dist/datetimepicker.min.js`
     - `https://cdn.jsdelivr.net/npm/datetimepicker.js@X.Y.Z/dist/datetimepicker.min.css`
   - cdnjs: submit package metadata to `cdnjs/packages` once; future npm releases can auto-sync.

## Usage

### Initialize Inline Picker
This mode shows the picker inline on the page.

```html
<div id="inline-picker"></div>

<script>
  new DateTimePicker(document.getElementById('inline-picker'), {
    mode: 'inline',
    useBootstrap: true,  // Use Bootstrap 5 styles
    showCalendar: true,  // Show calendar
    showSliders: true,   // Show time sliders
    showUtcToggle: true, // Show UTC toggle
    language: 'en-US'    // Language setting
  });
</script>
```

### Initialize Input Picker
This mode shows the picker when you click on the input field.

```html
<input type="text" id="input-picker" class="form-control" readonly>

<script>
  new DateTimePicker(document.getElementById('input-picker'), {
    mode: 'input',
    useBootstrap: true,
    sliders: ['hours', 'minutes', 'seconds'],
    showSliderValues: false
  });
</script>
```

### Popup outside an overflow container

For input or button popups inside a scrolling or clipping container, pass an
`HTMLElement` in the same document as `appendTo`. Choose an ancestor outside
the clipping container; use the dialog root when focus must remain inside it.

```javascript
const input = document.getElementById('input-picker');
const picker = new DateTimePicker(input, {
  mode: 'input',
  appendTo: input.closest('.modal, .ui-dialog') || document.body
});
// When finished: picker.destroy();
```

The fixed-position popup tracks scrolling, resizing and popup size changes,
flips above the trigger when appropriate, and scrolls internally if too tall.
Its wrapper has class `dtp-popup-portal`; its default z-index can be overridden
in CSS. Destroying the picker removes its portal and listeners. Detaching the
trigger or portal root also destroys it; hiding a Bootstrap modal closes it.
The supplied root must not itself clip the popup. Rotated or skewed containing
blocks are not supported. The default `appendTo: null` retains the existing
placement, and inline mode ignores `appendTo`.

Portal popups also accept `placement` and `anchorElement`:

```javascript
new DateTimePicker(input, {
  mode: 'input',
  appendTo: document.body,
  anchorElement: input.closest('.cell-editor'), // position against this box instead of the trigger
  placement: 'below'                            // 'auto' (default), 'above' or 'below'
});
```

`anchorElement` must be an `HTMLElement` in the trigger's document. The popup is
positioned against its bounding box and tracks its resizing; if it is
disconnected, the trigger is used again. `placement: 'auto'` keeps the previous
behavior: below, flipping above only when the popup does not fit below and
there is more room above. `'above'` or `'below'` keeps the requested side while
it has at least 160px (or the popup's full height) of room, otherwise uses the
roomier side. The popup never overlaps the anchor; it scrolls internally when
its side is too short. The resolved side is exposed as
`data-dtp-placement="above|below"` on the portal wrapper. Scroll, resize and
`ResizeObserver` notifications are coalesced into one animation frame, and
unchanged geometry is not rewritten, so the popup does not trigger
`ResizeObserver` loop errors.

### Date-Only Mode

Use `dateOnly: true` when you want the picker to work strictly as a date picker.

- Time sliders are disabled/hidden.
- UTC toggle is hidden.
- Input/output value is `YYYY-MM-DD`.

```html
<input type="text" id="date-only-picker" class="form-control" readonly>

<script>
  new DateTimePicker(document.getElementById('date-only-picker'), {
    mode: 'input',
    dateOnly: true,
    showNowButton: true,
    language: 'en-US'
  });
</script>
```

### Parse incoming values as UTC (without requiring `Z`)

If your API sends values like `2026-07-07T12:30:00` and you want those treated as UTC by default, set `inputTimeZone: 'utc'`.

```javascript
new DateTimePicker(document.getElementById('input-picker'), {
  mode: 'input',
  inputTimeZone: 'utc',
  initialValue: '2026-07-07T12:30:00'
});
```

Strings that already include a timezone (for example `Z` or `+02:00`) still use that explicit timezone.

### Display UTC without `Z` (when your UI already says UTC)

If your field label already makes timezone explicit (for example `Start Time (UTC)`), `defaultToUTC: true` now uses UTC parsing for naive input values automatically and keeps the default no-`Z` output style.

```javascript
new DateTimePicker(document.getElementById('start-time'), {
  mode: 'input',
  defaultToUTC: true
});
```

You can still force output suffix behavior explicitly when needed:

```javascript
new DateTimePicker(document.getElementById('start-time'), {
  mode: 'input',
  defaultToUTC: true,
  utcSuffix: false
});
```

This keeps values like `2026-07-09T21:38` and avoids accidental local-time conversion.

### Initialize all `.datepick` inputs explicitly

If you want the helper to wire up every `.datepick` element on the page, call it explicitly where you need it:

```html
<input id="startTime" class="datepick">
<input id="stopTime" class="datepick">

<script>
  window.initDateTimePickers({
    mode: 'input',
    sliders: ['hours', 'minutes', 'seconds'],
    showUtcToggle: false,
    showSelectedDatetime: false,
    showSliderValues: false
  });
</script>
```

### Style via initializer (`themeVariables`)

You can override CSS custom properties per picker instance without forking the stylesheet:

```javascript
new DateTimePicker(document.getElementById('demo-picker'), {
  mode: 'input',
  themeVariables: {
    '--dtp-width': '285px',
    '--dtp-dow-bg-color': '#000000',
    '--dtp-dow-text-color': '#ffffff',
    '--dtp-nav-btn-radius': '999px',
    '--dtp-nav-btn-min-width': '28px',
    '--dtp-nav-btn-min-height': '28px'
  }
});
```

The `theme` object also supports slider-specific fields such as `sliderTrackColor` and `sliderThumbColor`.

### Theme Resolution Order (important)

The picker now resolves styling in this order (lowest to highest priority):

1. Base CSS variables from `datetimepicker.css`
2. Preset class from `themeClass` (if provided)
3. If no `themeClass` is provided and `useBootstrap: true`, automatic `dtp-theme-bootstrap` preset is used
4. `theme` object keys (mapped to picker CSS variables)
5. `themeVariables` raw CSS custom properties (`--dtp-*`) as final overrides

This means `themeVariables` always wins when keys overlap.

### Bootstrap Dark Mode

For Bootstrap users, dark mode works when:

- Bootstrap CSS is loaded,
- `useBootstrap: true` is set,
- and your page (or ancestor) sets `data-bs-theme="dark"`.

Example:

```html
<html data-bs-theme="dark">
  <!-- ... -->
</html>
```

```javascript
new DateTimePicker(document.getElementById('demo-picker'), {
  mode: 'input',
  useBootstrap: true
});
```

If you also pass a `theme` object, only the keys you provide override Bootstrap variables.

### Initialize Button Picker
This mode shows the picker when you click a button.

```html
<button id="button-picker" class="btn btn-primary">Pick Date and Time</button>

<script>
  new DateTimePicker(document.getElementById('button-picker'), {
    mode: 'button',
    useBootstrap: true
  });
</script>
```

## Options

| Option                 | Type                     | Default               | Description                                                                                                            |
|------------------------|--------------------------|-----------------------|------------------------------------------------------------------------------------------------------------------------|
| `language`             | `string`                 | `'en-US'`             | Locale used by `Intl` formatting.                                                                                      |
| `firstDayOfWeek`       | `number`                 | `0`                   | Week start day (`0` Sunday ... `6` Saturday).                                                                          |
| `monthLabelFormat`     | `string`                 | `'long'`              | Month labels: `'long'`, `'short'`, `'narrow'`.                                                                         |
| `weekdayLabelFormat`   | `string`                 | `'short'`             | Weekday labels: `'long'`, `'short'`, `'narrow'`.                                                                       |
| `dateTimeFormat`       | `object \| null`         | `null`                | Optional `Intl.DateTimeFormat` options for local datetime output.                                                      |
| `inputTimeZone`        | `'local' \| 'utc'`       | `'local'`             | How naive incoming strings are parsed (`'local'` or `'utc'`).                                                          |
| `defaultToUTC`         | `boolean`                | `false`               | Initial UTC toggle state and UTC-first formatting behavior.                                                            |
| `utcSuffix`            | `boolean \| null`        | `null`                | Controls whether UTC output includes trailing `Z` (`false` hides it).                                                  |
| `dateOnly`             | `boolean`                | `false`               | Date-picker mode only: disables time UI/logic and uses `YYYY-MM-DD` output.                                            |
| `timeOnly`             | `boolean`                | `false`               | Use time parts instead of a date; omit calendar, navigation and timezone controls.                                     |
| `timeOnlyControl`      | `'number' \| 'slider'`   | `'number'`            | Use numeric inputs or range sliders for time-only hours, minutes and seconds.                                          |
| `duration`             | `boolean`                | `false`               | With `timeOnly`, allow a negative sign and hours above 23.                                                               |
| `hourMax`              | `number`                 | `23`                  | Maximum hour; use e.g. `838` with `duration: true`.                                                                     |
| `timeUnits`            | `object \| null`         | `null`                | Per-unit limits and steps, e.g. `{ hours: { min: 0, max: 838, step: 1 } }`.                                          |
| `fractionalDigits`     | `integer \| null`        | `null`                | Opt in to 0–9 fractional digits and precise unit sliders; `null` keeps legacy formatting and sliders.                 |
| `showCalendar`         | `boolean`                | `true`                | Show/hide the calendar grid.                                                                                           |
| `showDaysOfWeek`       | `boolean`                | `true`                | Show/hide weekday headers.                                                                                             |
| `showSliders`          | `boolean`                | `true`                | Show/hide time sliders.                                                                                                |
| `showSliderValues`     | `boolean`                | `false`               | Show/hide the numeric value next to each slider.                                                                       |
| `showFractionSliderValues` | `boolean`           | `true`                | Show/hide the numeric value next to millisecond, microsecond and nanosecond sliders.                                    |
| `showTimezoneSelect`   | `boolean`                | `false`               | Show an independent fixed-offset selector in normal date/time mode.                                                    |
| `timezoneOffset`       | `integer`                | `0`                   | Initial selected offset in minutes east of UTC.                                                                         |
| `timezoneOffsets`      | `integer[] \| null`      | `null`                | Allowed offset minutes; `null` uses 15-minute increments from -720 through +840 plus the initial offset.                |
| `showUtcToggle`        | `boolean`                | `true`                | Show/hide UTC toggle.                                                                                                  |
| `showDoyToggle`        | `boolean`                | `false`               | Show/hide day-of-year toggle.                                                                                          |
| `showSelectedDatetime` | `boolean`                | `true`                | Show/hide readonly datetime display input.                                                                             |
| `showNowButton`        | `boolean`                | `true`                | Show/hide the "Now" button.                                                                                            |
| `showCloseButton`      | `boolean`                | `true`                | Show/hide the "Close" button.                                                                                          |
| `closeOnClickOutside`  | `boolean`                | `true`                | In `input`/`button` modes, close the picker when clicking outside it (including another picker's trigger). Selecting a day or using the time controls keeps it open. Forced `true` when `showCloseButton` is `false`. |
| `sliders`              | `string[]`               | `['hours','minutes']` | Units `hours`, `minutes`, `seconds`, `nanoseconds`; `timeOnly` defaults to hours, minutes and seconds.                   |
| `nowSetsTime`          | `boolean`                | `false`               | In date modes, if true "Now" sets date + time; otherwise date only. Time-only always sets the current clock time.      |
| `datetimeLabel`        | `string \| undefined`    | `undefined`           | Label beside the selected datetime field.                                                                              |
| `minDate`              | `Date \| string \| null` | `null`                | Minimum selectable date (inclusive).                                                                                   |
| `maxDate`              | `Date \| string \| null` | `null`                | Maximum selectable date (inclusive).                                                                                   |
| `disabledWeekdays`     | `number[]`               | `[]`                  | Weekday indexes to lock (`0..6`).                                                                                      |
| `disabledDates`        | `Array<Date\|string>`    | `[]`                  | Specific locked dates.                                                                                                 |
| `markers`              | `Array<object>`          | `[]`                  | Per-day marker objects (`date`, `label`, `tooltip`, `color`, `className`).                                             |
| `showMarkerLegend`     | `boolean`                | `false`               | Show a marker legend in the footer when labeled markers exist.                                                         |
| `markerLegendMaxItems` | `number`                 | `6`                   | Maximum marker legend items before showing `+N`.                                                                       |
| `labels`               | `object`                 | Locale-aware defaults | Override button/ARIA/toggle labels for localization.                                                                   |
| `mode`                 | `string`                 | `'inline'`            | Picker mode: `'inline'`, `'input'`, `'button'`.                                                                        |
| `appendTo`             | `HTMLElement \| null`    | `null`                | Mount input/button popups in this element instead of the trigger's parent; ignored in inline mode.                      |
| `anchorElement`        | `HTMLElement \| null`    | `null`                | Portal popups only: position against this element instead of the trigger.                                              |
| `placement`            | `string`                 | `'auto'`              | Portal popups only: `'auto'`, `'above'` or `'below'` relative to the anchor.                                            |
| `useBootstrap`         | `boolean`                | `false`               | Enable Bootstrap style classes.                                                                                        |
| `themeClass`           | `string \| string[]`     | `''`                  | Optional CSS preset class(es), e.g. `dtp-theme-bootstrap`, `dtp-theme-dark`.                                           |
| `theme`                | `object \| null`         | `null`                | Mapped theme overrides (friendly keys like `primaryColor`, `dowBackgroundColor`).                                      |
| `themeVariables`       | `object \| null`         | `null`                | Raw CSS variable overrides (`--dtp-*`), applied last and highest priority.                                             |
| `onSelect`             | `function \| null`       | `null`                | Called with selected `Date` and fractional-seconds string when a day is picked.                                        |
| `onChange`             | `function \| null`       | `null`                | Called with current `Date` and fractional-seconds string when date/time changes.                                       |
| `onTimePartsChange`    | `function \| null`       | `null`                | Called with a copy of the time parts for `timeOnly` changes.                                                           |
| `onTimezoneChange`     | `function \| null`       | `null`                | Called with selected offset minutes when the offset changes.                                                          |
| `onInvalidSelect`      | `function \| null`       | `null`                | Called with `{ date, reason, cell }` when a locked date is clicked.                                                    |

## Example

```html
<div id="my-datetime-picker"></div>

<script>
  new DateTimePicker(document.getElementById('my-datetime-picker'), {
    mode: 'inline',
    closeOnClickOutside: true,
    showUtcToggle: true,
    showDoyToggle: true,
    language: 'en-US',
    monthLabelFormat: 'short',
    weekdayLabelFormat: 'narrow',
    disabledWeekdays: [0, 6],
    disabledDates: ['2026-12-24', '2026-12-25'],
    markers: [
      { date: '2026-12-25', label: 'Holiday', color: '#d32f2f', tooltip: 'Christmas Day' },
      { date: '2026-12-31', label: 'Release', color: '#0d6efd' }
    ],
    showMarkerLegend: true,
    markerLegendMaxItems: 4,
    labels: {
      now: 'Now',
      close: 'Close',
      dayOfMonthDayOfYear: 'Day / Year Day'
    },
    dateTimeFormat: { dateStyle: 'short', timeStyle: 'short' },
    onInvalidSelect: ({ date, reason }) => {
      console.warn('Blocked date', date, reason);
    },
    useBootstrap: true,
  });
</script>
```

### Available Methods

- Instantiate directly: **`new DateTimePicker(element, options)`**.
- `picker.getSelectedDate()` returns a copy of the selected JavaScript `Date`, or `null` in time-only mode.
- `picker.getFractionalSeconds()` returns the fractional second as exactly nine digits, without a decimal point.
- `picker.getTimezoneOffset()` returns the selected offset in minutes east of UTC, or `null` when the timezone selector is disabled.
- `picker.setTimezoneOffset(minutes)` selects a configured offset, returning `false` without changing the selection when unavailable or invalid.
- `picker.getZonedDate()` interprets the displayed wall-clock components at the selected fixed offset and returns a new `Date` instant, or `null` when the selector is unavailable.
- `picker.setDate(value)` accepts a `Date`, timestamp, or parseable date string and returns `true` on success. ISO-style date/time strings with one to nine fractional digits retain those digits. A `Date` or timestamp supplies only milliseconds; remaining digits are zero.
- `picker.setDate(date, fractionalSeconds)` also accepts a nine-digit fractional-seconds string. Its first three digits must match the parsed date's milliseconds; invalid input returns `false` without changing the selection. This supports transferring the result of `getSelectedDate()` and `getFractionalSeconds()` together.

The second argument to `onChange` and `onSelect` is the same nine-digit string. For example, `2026-01-02T03:04:05.123456Z` yields a `Date` with `123` milliseconds and the string `'123456000'`. JavaScript `Date` itself cannot represent the remaining digits. Calendar, time, and timezone changes preserve the fraction; the nanoseconds slider replaces it. Setting a new value replaces the fraction, and date-only mode clears it. "Now" preserves the fraction when changing only the day, or replaces it with the current milliseconds followed by zeros when `nowSetsTime` is enabled. `copyDateTime` transfers both components.

With the default `fractionalDigits: null`, formatted input/display output is unchanged and may omit fractional digits; use the accessor or callback argument for lossless precision. `Date`-based modes do not represent negative or extended-hour durations.

### Time-only and duration values

`timeOnly: true` removes the calendar and navigation. Its value is independent of JavaScript `Date`, including for ordinary 0–23 hour clocks. To edit signed durations, additionally set `duration: true` and an appropriate `hourMax`:

```javascript
const picker = new DateTimePicker(document.getElementById('sql-time'), {
  mode: 'input',
  timeOnly: true,
  timeOnlyControl: 'slider',
  duration: true,
  hourMax: 838,
  fractionalDigits: 6,
  showSliderValues: true,
  onTimePartsChange: ({ negative, hours, minutes, seconds, fractionalSeconds }) => {
    // fractionalSeconds is nine digits; use the first six for a SQL TIME(6).
  }
});

picker.setTimeParts({
  negative: true, hours: 123, minutes: 45, seconds: 6,
  fractionalSeconds: '123456000'
});
const parts = picker.getTimeParts();
```

`getTimeParts()` returns a copy and `setTimeParts(parts)` returns `false` without changing the selection for invalid values; all five fields are required. Minutes and seconds are 0–59, and hours are 0–23 unless duration mode is enabled. `hourMax` defaults to 23, and durations can configure it up to 999999. `timeUnits: { hours: { min: 0, max: 838, step: 1 }, minutes: { min: 0, max: 59, step: 1 } }` can override limits and integer steps for hours, minutes and seconds; values supplied by the user or API must meet them. `timeUnits.hours.max` overrides `hourMax`. These constraints also configure the existing date/time range sliders. Invalid configuration, combining `dateOnly` with `timeOnly`, or enabling `duration` without `timeOnly` throws `RangeError`.

Time-only input values use `[+|-]HH:MM[:SS[.fraction]]` (negative requires duration mode); the rendered value always includes seconds and the configured number of fractional digits. On opening, a valid typed input replaces the parts; invalid input is left untouched. A nonempty invalid initial time emits a warning and is not overwritten. The Now button sets the local current clock time when it satisfies the configured limits; otherwise it warns and leaves the value unchanged. The Close button dismisses a popup. Time-only callbacks use `onTimePartsChange`, not `onChange` or `onSelect`; `getSelectedDate()` returns `null` and `setDate()` returns `false` in this mode. Conversely, `getTimeParts()` returns `null` and `setTimeParts()` returns `false` in date modes. `copyDateTime` copies between two time-only pickers or two date pickers and rejects cross-mode copies.

Setting `fractionalDigits` in either mode renders millisecond, microsecond and, for precision 7–9, nanosecond-unit range controls as needed. Their steps restrict selections to the requested precision; 0 hides fractional controls. Time-only hour, minute and second controls default to numeric inputs; `timeOnlyControl: 'slider'` uses range sliders with the same limits and optional `showSliderValues` readouts. Date/time units remain range sliders. `showSliders: false` hides all these controls, including the duration sign. The stable selectors are `[data-dtp-unit="hours"]`, `[data-dtp-unit="minutes"]`, `[data-dtp-unit="seconds"]`, `[data-dtp-unit="negative"]`, `[data-dtp-unit="milliseconds"]`, `[data-dtp-unit="microseconds"]`, and `[data-dtp-unit="nanosecondDigits"]`; fractional readouts use `[data-dtp-value="milliseconds"]` and corresponding unit names. Override localized labels with `labels.hours`, `minutes`, `seconds`, `negative`, `milliseconds`, `microseconds`, or `nanosecondDigits`.

The nine-digit fraction remains intact when other fields change, even if the configured display precision is shorter. Changing a fractional unit replaces that three-digit unit and preserves the other units. The visible string contains only `fractionalDigits` digits, so use the parts or callback for all nine. With this option, date/time output uses `YYYY-MM-DD HH:MM:SS[.fraction]` in local mode or ISO-like UTC output, rather than `dateTimeFormat`; timezone suffix behavior still follows `utcSuffix`. Without it, existing formatting is unchanged.

Time-only mode is not a full replacement for every legacy timepicker API: it does not offer arbitrary format tokens, alternative fields, linked ranges, timezone lists or select-based controls. Date constraints and timezone toggles apply to date modes, not durations. With `fractionalDigits: null`, time-only output has no fractional controls or displayed fraction; use an explicit precision when editing fractions. The Close button dismisses popup modes; inline mode remains visible.

### Timezone offsets and slider readouts

Set `showSliderValues: true` to show the current hour, minute and second values alongside the existing range sliders; selectors are `[data-dtp-value="hours"]`, `[data-dtp-value="minutes"]`, and `[data-dtp-value="seconds"]`. Fractional controls show their readouts by default; set `showFractionSliderValues: false` to omit the `[data-dtp-value="milliseconds"]`, `microseconds` and `nanosecondDigits` readouts and use the same no-value row layout as other sliders. Fraction values and input output are unaffected. The `showSliderValues` default remains `false`.

For normal date/time mode, `showTimezoneSelect: true` adds `[data-dtp-unit="timezone"]`. Its default list runs from UTC-12:00 to UTC+14:00 in 15-minute steps, adding the initial offset if necessary. The default selection is UTC+00:00, not an automatically detected local zone; use `timezoneOffset: -new Date().getTimezoneOffset()` to initialize it from the browser's current local offset. Supply `timezoneOffsets` as a nonempty array of unique integer minutes east of UTC and `timezoneOffset` as one of its members; custom entries may use any minute within -720 to +840. For example:

```javascript
new DateTimePicker(element, {
  showSliderValues: true,
  showTimezoneSelect: true,
  timezoneOffsets: [-720, 0, 330, 345, 840],
  timezoneOffset: 345,
  labels: { timezone: 'Time zone' },
  onTimezoneChange: minutes => console.log(minutes)
});
```

Changing the selection is **metadata only**: it does not convert the existing `Date`, shift wall-clock values, change the fraction, append an offset to output, configure a database session, or invoke `onChange`. SQL date/time inputs can therefore keep storing wall-clock components without a zone suffix; the consumer must explicitly decide how to interpret or persist the offset. To opt into instant interpretation, call `getZonedDate()`: displayed `03:00` at UTC+05:30 becomes `21:30Z` on the previous day. Its `Date` retains milliseconds, while `getFractionalSeconds()` retains all nine digits. It uses whichever wall-clock fields are currently displayed by the local/UTC toggle.

`onTimezoneChange` runs after an actual selection change, including via `setTimezoneOffset`, but not on initialization or reselecting the same value. The existing local/UTC toggle retains its normal behavior independently; `setDate` and `copyDateTime` do not transfer or change the offset. This selector is absent in date-only and time-only modes. Fixed offsets do not model daylight-saving rules or named timezones. Invalid enabled-selector configuration throws `RangeError`.

### Development checks

Run `npm install`, `npm test`, and `npm run build`. To test the generated bundle on Windows PowerShell, run `$env:DTP_TEST_DIST='1'; npm test; Remove-Item Env:DTP_TEST_DIST`.

### Styles and Layout

By default, the DateTimePicker is styled using basic CSS. However, if you want it to match the Bootstrap 5 design language, simply pass the `useBootstrap: true` option when initializing the picker.

If you prefer to style the picker yourself, you can override the CSS styles in your own stylesheets.

## Customization

You can customize the appearance and behavior of the DateTimePicker by modifying the following elements:

- **Calendar**: Displays a month view where you can select a day.
- **Date-only mode**: Disable all time controls and output date-only values.
- **Time Sliders**: Allow users to pick hours, minutes, seconds, and nanoseconds.
- **UTC Toggle**: Switch between UTC and local time.
- **Day of Year (DOY)**: Optionally display the day of the year.
- **Week start day**: Set start day of the week (Sunday, Monday, etc.).
- **Lockout rules**: Use `minDate`, `maxDate`, `disabledWeekdays`, and `disabledDates`.
- **Date markers**: Annotate specific days using `markers`.
- **Localized labels**: Override built-in UI strings through `labels`.

## Contribution

We welcome contributions to improve this library! Please feel free to fork the repository and submit pull requests.

## Potential Improvements

- Theme presets beyond the default CSS and Bootstrap (for example Tailwind); custom colors are already possible through `themeVariables`/CSS variables
- User-facing error handling and validation feedback (invalid typed input currently logs a console warning or is ignored rather than showing an inline message)
- TypeScript type definitions
- Range-picker: Either
  - 2 pickers where picking one sets the lockout for the other
  - or 1 picker where you can select a date range
    - callbacks for onRangeStart/onRangeEnd
- Improve keyboard navigation
  - Move through the calendar with arrow keys rather than Tab (days currently support Enter/Space only)
- Mobile friendliness
- Animations
- Slider layout options (for example placing labels above sliders or inlining them to save space; numeric readouts can already be hidden with `showSliderValues`/`showFractionSliderValues`)
- Submit the package to cdnjs (jsDelivr already serves the npm and GitHub releases)

### Bugs and Issues

- Nanoseconds doesn't appear to change using arrow keys in legacy mode (`fractionalDigits: null`). The likely cause is the single slider's resolution: it spans 0–999,999,999 with a step of 1, so each key press moves the value by 1 ns, which does not visibly move the thumb or change the millisecond-based `Date`. Setting `fractionalDigits` uses separate millisecond/microsecond/nanosecond sliders (0–999 each) instead.

If you encounter any issues, please report them via GitHub Issues.

## License

This library is open-source and licensed under the [MIT License](LICENSE).

---

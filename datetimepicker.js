class DateTimePicker {
    static defaultSettings = {
        // Locale & calendar
        language: 'en-US',
        firstDayOfWeek: 0,         // 0 = Sunday, 1 = Monday, etc.
        initialValue: null,        // Initial date value (Date object or parseable string)
        monthLabelFormat: 'long',  // Intl month format: 'long' | 'short' | 'narrow'
        weekdayLabelFormat: 'short', // Intl weekday format: 'long' | 'short' | 'narrow'
        dateTimeFormat: null,      // Optional Intl.DateTimeFormat options for local output
        inputTimeZone: 'local',    // How to interpret incoming strings without timezone: 'local' | 'utc'

        // Display mode: 'inline' | 'input' | 'button'
        mode: 'inline',
        appendTo: null,
        placement: 'auto',         // Portal popups: 'auto' | 'above' | 'below'
        anchorElement: null,       // Portal popups: element to position against (defaults to trigger)
        dateOnly: false,
        timeOnly: false,
        timeOnlyControl: 'number',
        duration: false,
        hourMax: 23,
        timeUnits: null,
        fractionalDigits: null,

        // Visibility toggles
        showCalendar: true,
        showDaysOfWeek: true,
        showSliders: true,
        showUtcToggle: true,       // renamed from showUTC
        showDoyToggle: false,      // renamed from showDOYtoggle (was lowercase 't')
        showSelectedDatetime: true,
        showSliderValues: false,
        showFractionSliderValues: true,
        showTimezoneSelect: false,
        timezoneOffsets: null,
        timezoneOffset: 0,
        showNowButton: true,
        showCloseButton: true,
        closeOnClickOutside: true,

        // Sliders: which time components to show
        // renamed from slidersToShow; valid values: 'hours', 'minutes', 'seconds', 'nanoseconds'
        sliders: ['hours', 'minutes'],

        // "Now" button behaviour
        nowSetsTime: false,        // renamed from setNowIncludesTime

        // Optional custom label for the datetime display row (null = auto)
        datetimeLabel: undefined,  // renamed from dayTimeLabel

        // Disable rules
        minDate: null,
        maxDate: null,
        disabledWeekdays: [],      // Array of weekday indexes [0..6]
        disabledDates: [],         // Array of Date/string values (YYYY-MM-DD preferred)

        // Optional day markers shown on specific dates
        // [{ date: '2026-12-25', label: 'Holiday', color: '#d32f2f', tooltip: 'Christmas', className: 'my-marker' }]
        markers: [],
        showMarkerLegend: false,
        markerLegendMaxItems: 6,

        // UI strings (localizable overrides)
        labels: {
            prevMonth: 'Previous Month',
            nextMonth: 'Next Month',
            selectMonth: 'Select Month',
            selectYear: 'Select Year',
            toggleUtc: 'Toggle UTC Time',
            toggleDoy: 'Toggle Day of Year',
            dayOfMonthDayOfYear: 'Day of Month/Day of Year',
            now: 'Now',
            close: 'Close',
        },

        // Styling
        useBootstrap: false,
        themeClass: '',
        themeVariables: null,
        theme: null,

        // UTC default
        defaultToUTC: false,
        utcSuffix: null,           // null = auto: false when defaultToUTC is true, true otherwise

        // Callbacks
        onSelect: null,            // renamed from onDateSelect; called with (Date) on day click
        onChange: null,            // renamed from onTimeChange; called with (Date) on any change
        onTimePartsChange: null,
        onTimezoneChange: null,
        onInvalidSelect: null,     // called with ({ date, reason, cell }) when a locked date is clicked
    };

    static normalizeOptions(options = {}) {
        const normalized = { ...options };

        if (Object.prototype.hasOwnProperty.call(normalized, 'showUTC') && !Object.prototype.hasOwnProperty.call(normalized, 'showUtcToggle')) {
            normalized.showUtcToggle = normalized.showUTC;
        }
        if (Object.prototype.hasOwnProperty.call(normalized, 'showDOYtoggle') && !Object.prototype.hasOwnProperty.call(normalized, 'showDoyToggle')) {
            normalized.showDoyToggle = normalized.showDOYtoggle;
        }
        if (Array.isArray(normalized.slidersToShow) && !Array.isArray(normalized.sliders)) {
            normalized.sliders = normalized.slidersToShow.map((name) => name === 'milliseconds' ? 'nanoseconds' : name);
        }
        if (Object.prototype.hasOwnProperty.call(normalized, 'setNowIncludesTime') && !Object.prototype.hasOwnProperty.call(normalized, 'nowSetsTime')) {
            normalized.nowSetsTime = normalized.setNowIncludesTime;
        }
        if (Object.prototype.hasOwnProperty.call(normalized, 'dayTimeLabel') && !Object.prototype.hasOwnProperty.call(normalized, 'datetimeLabel')) {
            normalized.datetimeLabel = normalized.dayTimeLabel;
        }
        if (typeof normalized.onDateSelect === 'function' && typeof normalized.onSelect !== 'function') {
            normalized.onSelect = normalized.onDateSelect;
        }
        if (typeof normalized.onTimeChange === 'function' && typeof normalized.onChange !== 'function') {
            normalized.onChange = normalized.onTimeChange;
        }

        // When starting in UTC mode, parse timezone-naive values as UTC unless explicitly overridden.
        if (normalized.defaultToUTC === true && !Object.prototype.hasOwnProperty.call(normalized, 'inputTimeZone')) {
            normalized.inputTimeZone = 'utc';
        }

        return normalized;
    }

    static defaultTheme = {
        // Colors
        primaryColor: '#0d6efd',
        secondaryColor: '#6c757d',
        dangerColor: '#dc3545',
        successColor: '#198754',
        warningColor: '#ffc107',
        infoColor: '#0dcaf0',

        // Background Colors
        backgroundColor: 'white',
        hoverColor: '#e0e0ff',
        disabledColor: '#f1f1f1',
        dowBackgroundColor: 'transparent',
        sliderTrackColor: '#dddddd',
        sliderThumbColor: '#000000',

        // Text Colors
        textColor: '#000',
        textMuted: '#666',

        // Border
        borderColor: '#ccc',
        borderWidth: '1px',
        borderRadius: '0.25rem',
        buttonBorderRadius: '0.25rem',

        // Shadows
        shadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
    };

    constructor(element, options) {
        options = DateTimePicker.normalizeOptions(options || {});
        const userLabels = options && typeof options.labels === 'object' ? options.labels : {};

        // Merge default settings with the provided options
        this.settings = { ...DateTimePicker.defaultSettings, ...options };
        this.triggerElement = element;

        // Ensure language is always set and non-empty
        if (!this.settings.language) {
            this.settings.language = 'en-US';
        }

        if (!Number.isInteger(this.settings.firstDayOfWeek) || this.settings.firstDayOfWeek < 0 || this.settings.firstDayOfWeek > 6) {
            this.settings.firstDayOfWeek = 0;
        }

        if (!['local', 'utc'].includes(this.settings.inputTimeZone)) {
            this.settings.inputTimeZone = this.settings.defaultToUTC ? 'utc' : 'local';
        }
        if (![null, true, false].includes(this.settings.utcSuffix)) {
            this.settings.utcSuffix = null;
        }

        this.settings.monthLabelFormat = this.normalizeWidthOption(this.settings.monthLabelFormat, 'long');
        this.settings.weekdayLabelFormat = this.normalizeWidthOption(this.settings.weekdayLabelFormat, 'short');
        this.settings.labels = this.getLocalizedLabels(this.settings.language, userLabels);

        // Validate mode
        if (!['inline', 'input', 'button'].includes(this.settings.mode)) {
            console.warn(`DateTimePicker: unknown mode "${this.settings.mode}", falling back to "inline".`);
            this.settings.mode = 'inline';
        }

        this.normalizeDateOnlySettings();
        this.normalizeCloseSettings();
        this.normalizeTimeSettings(options);
        this.initializeTimezoneSelect();
        this.portalRoot = null;
        if (this.settings.mode !== 'inline' && this.settings.appendTo !== null) {
            const root = this.settings.appendTo;
            if (!(root instanceof HTMLElement) || root.ownerDocument !== element.ownerDocument) {
                throw new TypeError('DateTimePicker: appendTo must be an HTMLElement in the trigger document.');
            }
            this.portalRoot = root;
        }
        if (!['auto', 'above', 'below'].includes(this.settings.placement)) {
            throw new TypeError("DateTimePicker: placement must be 'auto', 'above' or 'below'.");
        }
        const anchor = this.settings.anchorElement;
        if (anchor !== null && anchor !== undefined &&
            (!(anchor instanceof HTMLElement) || anchor.ownerDocument !== element.ownerDocument)) {
            throw new TypeError('DateTimePicker: anchorElement must be an HTMLElement in the trigger document.');
        }

        // Initialize selected date. For input mode, respect an existing input value when initialValue is omitted.
        const initialDate = this.settings.timeOnly ? new Date() : this.resolveInitialDate(element);
        this.selectedDate = isNaN(initialDate.getTime()) ? new Date() : initialDate;
        if (this.settings.timeOnly) {
            const initialValue = this.settings.initialValue ??
                (this.settings.mode === 'input' && element instanceof HTMLInputElement ? element.value : '');
            const initialParts = this.parseTimeParts(initialValue);
            if (initialValue && !initialParts) {
                console.warn('DateTimePicker: invalid initial time value.');
                this.preserveInvalidTimeInput = true;
            }
            this.timeParts = initialParts || {
                negative: false, hours: this.timeUnitLimits.hours.min,
                minutes: this.timeUnitLimits.minutes.min, seconds: this.timeUnitLimits.seconds.min,
                fractionalSeconds: '000000000',
            };
            this.fractionalSeconds = this.timeParts.fractionalSeconds;
        }
        if (this.settings.dateOnly) {
            this.clearTime(this.selectedDate);
            this.fractionalSeconds = '000000000';
        }

        // Placeholder for the container, which will be initialized in `init`
        this.container = null;
        this.boundHandleTriggerClick = null;
        this.boundHandleDocumentClick = null;

        // Build normalized lookup structures used during rendering and selection.
        this.prepareConstraints();
        this.prepareMarkers();

        // Call the initialization method
        this.init(element);
    }

    normalizeDateOnlySettings() {
        if (!this.settings.dateOnly) return;
        this.settings.showSliders = false;
        this.settings.showUtcToggle = false;
        this.settings.sliders = [];
        this.settings.nowSetsTime = false;
    }

    normalizeTimeSettings(options) {
        if (!['number', 'slider'].includes(this.settings.timeOnlyControl)) {
            throw new RangeError('DateTimePicker: timeOnlyControl must be number or slider.');
        }
        if (this.settings.timeOnly && this.settings.dateOnly) {
            throw new RangeError('DateTimePicker: timeOnly and dateOnly cannot be combined.');
        }
        if (this.settings.duration && !this.settings.timeOnly) {
            throw new RangeError('DateTimePicker: duration requires timeOnly.');
        }
        const digits = this.settings.fractionalDigits;
        if (digits !== null && (!Number.isInteger(digits) || digits < 0 || digits > 9)) {
            throw new RangeError('DateTimePicker: fractionalDigits must be null or an integer from 0 to 9.');
        }
        const limits = this.settings.timeUnits || {};
        const defaults = { hours: this.settings.hourMax, minutes: 59, seconds: 59 };
        this.timeUnitLimits = {};
        for (const [unit, max] of Object.entries(defaults)) {
            const config = limits[unit] || {};
            const min = config.min ?? 0;
            const maximum = config.max ?? max;
            const step = config.step ?? 1;
            const ceiling = unit === 'hours' && this.settings.duration ? 999999 : unit === 'hours' ? 23 : 59;
            if (![min, maximum, step].every(Number.isSafeInteger) || min < 0 ||
                maximum > ceiling || maximum < min || step < 1) {
                throw new RangeError(`DateTimePicker: invalid ${unit} limits.`);
            }
            this.timeUnitLimits[unit] = { min, max: maximum, step };
        }
        if (this.settings.timeOnly && !Object.prototype.hasOwnProperty.call(options, 'sliders') &&
            !Object.prototype.hasOwnProperty.call(options, 'slidersToShow')) {
            this.settings.sliders = ['hours', 'minutes', 'seconds'];
        }
    }

    initializeTimezoneSelect() {
        this.selectedTimezoneOffset = null;
        if (!this.settings.showTimezoneSelect || this.settings.dateOnly || this.settings.timeOnly) return;
        const offsets = this.settings.timezoneOffsets === null
            ? Array.from({ length: 105 }, (_, index) => -720 + index * 15)
            : this.settings.timezoneOffsets;
        if (this.settings.timezoneOffsets === null && Number.isInteger(this.settings.timezoneOffset) &&
            this.settings.timezoneOffset >= -720 && this.settings.timezoneOffset <= 840 &&
            !offsets.includes(this.settings.timezoneOffset)) {
            offsets.push(this.settings.timezoneOffset);
            offsets.sort((a, b) => a - b);
        }
        if (!Array.isArray(offsets) || offsets.length === 0 ||
            offsets.some(offset => !Number.isInteger(offset) || offset < -720 || offset > 840) ||
            new Set(offsets).size !== offsets.length || !offsets.includes(this.settings.timezoneOffset)) {
            throw new RangeError('DateTimePicker: invalid timezone offsets or initial offset.');
        }
        this.timezoneOffsets = offsets.slice();
        this.selectedTimezoneOffset = this.settings.timezoneOffset;
    }

    normalizeCloseSettings() {
        // If the close button is hidden there must be another dismiss path —
        // force outside-click close so the picker is never inescapable.
        if (!this.settings.showCloseButton) {
            this.settings.closeOnClickOutside = true;
        }
    }

    clearTime(date) {
        if (!(date instanceof Date) || isNaN(date.getTime())) return;
        if (this.isUtcMode()) {
            date.setUTCHours(0, 0, 0, 0);
        } else {
            date.setHours(0, 0, 0, 0);
        }
    }

    // --- Timezone-aware calendar helpers -------------------------------------
    // The calendar can display in local time or UTC. All "calendar date" logic
    // (which day cell is rendered/highlighted, month/year headers, keys, etc.)
    // must read the year/month/day/weekday in the *active* display timezone so
    // that an instant like 2026-02-08T00:00Z is shown on Feb 8 rather than being
    // shifted to the previous/next day by the local timezone offset.
    isUtcMode() {
        return this.utcToggle ? this.utcToggle.checked : !!this.settings.defaultToUTC;
    }

    calYear(date)    { return this.isUtcMode() ? date.getUTCFullYear() : date.getFullYear(); }
    calMonth(date)   { return this.isUtcMode() ? date.getUTCMonth()    : date.getMonth(); }
    calDay(date)     { return this.isUtcMode() ? date.getUTCDate()     : date.getDate(); }
    calWeekday(date) { return this.isUtcMode() ? date.getUTCDay()      : date.getDay(); }

    // Build a midnight Date for the given calendar year/month/day in the active mode.
    makeCalendarDate(year, month, day) {
        return this.isUtcMode()
            ? new Date(Date.UTC(year, month, day))
            : new Date(year, month, day);
    }

    // Atomically set the calendar year/month/day on selectedDate while preserving
    // its time-of-day, in the active display timezone.
    setSelectedYMD(year, month, day) {
        if (this.isUtcMode()) {
            this.selectedDate.setUTCFullYear(year, month, day);
        } else {
            this.selectedDate.setFullYear(year, month, day);
        }
    }

    // Sync the month/year dropdowns to the currently selected date (active mode).
    syncDropdownsToSelected() {
        this.monthSelect.value = this.calMonth(this.selectedDate);
        this.yearSelect.value  = this.calYear(this.selectedDate);
    }

    resolveInitialDate(element) {
        const explicitInitial = this.parseDateLike(this.settings.initialValue);
        if (explicitInitial) {
            this.setFractionalSecondsFromValue(this.settings.initialValue, explicitInitial);
            return explicitInitial;
        }

        if (this.settings.mode === 'input' && element instanceof HTMLInputElement) {
            const fromInput = this.parseDateLike(element.value);
            if (fromInput) {
                this.setFractionalSecondsFromValue(element.value, fromInput);
                return fromInput;
            }
        }

        const now = new Date();
        this.setFractionalSecondsFromValue(now, now);
        return now;
    }

    setFractionalSecondsFromValue(value, date) {
        const match = typeof value === 'string'
            ? value.trim().match(/[T\s]\d{2}:\d{2}:\d{2}\.(\d{1,9})(?:Z|[+-]\d{2}(?::?\d{2})?)?$/i)
            : null;
        this.fractionalSeconds = match
            ? match[1].padEnd(9, '0')
            : String(date.getMilliseconds()).padStart(3, '0') + '000000';
    }

    parseDateLike(value) {
        if (value === null || value === undefined || value === '') return null;

        if (value instanceof Date) {
            const parsedDate = new Date(value);
            return isNaN(parsedDate.getTime()) ? null : parsedDate;
        }

        if (typeof value === 'number') {
            const parsedNumber = new Date(value);
            return isNaN(parsedNumber.getTime()) ? null : parsedNumber;
        }

        if (typeof value === 'string') {
            const trimmed = value.trim();
            if (!trimmed) return null;

            if (this.hasExplicitTimeZone(trimmed)) {
                const explicit = new Date(trimmed);
                return isNaN(explicit.getTime()) ? null : explicit;
            }

            const naive = this.parseNaiveDateString(trimmed);
            if (naive) return naive;

            const fallback = new Date(trimmed);
            return isNaN(fallback.getTime()) ? null : fallback;
        }

        const parsed = new Date(value);
        return isNaN(parsed.getTime()) ? null : parsed;
    }

    hasExplicitTimeZone(value) {
        // Only treat a trailing offset as timezone when a time component exists.
        const hasTime = /[T\s]\d{2}:\d{2}/.test(value);
        return hasTime && /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(value);
    }

    parseNaiveDateString(value) {
        const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?$/);
        if (!match) return null;

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const hour = match[4] === undefined ? 0 : Number(match[4]);
        const minute = match[5] === undefined ? 0 : Number(match[5]);
        const second = match[6] === undefined ? 0 : Number(match[6]);
        const fraction = match[7] || '';
        const millisecond = Number(fraction.slice(0, 3).padEnd(3, '0'));

        if (month < 1 || month > 12 || day < 1 || day > 31) return null;
        if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return null;

        if (this.settings.inputTimeZone === 'utc') {
            const asUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
            if (asUtc.getUTCFullYear() !== year || asUtc.getUTCMonth() !== month - 1 || asUtc.getUTCDate() !== day) {
                return null;
            }
            return asUtc;
        }

        const asLocal = new Date(year, month - 1, day, hour, minute, second, millisecond);
        if (asLocal.getFullYear() !== year || asLocal.getMonth() !== month - 1 || asLocal.getDate() !== day) {
            return null;
        }
        return asLocal;
    }

    normalizeWidthOption(value, fallback) {
        const allowed = new Set(['long', 'short', 'narrow']);
        return allowed.has(value) ? value : fallback;
    }

    getLocalizedLabels(language, userLabels = {}) {
        const lang = (language || 'en-US').split('-')[0].toLowerCase();
        const localizedDefaults = {
            en: { prevMonth: 'Previous Month', nextMonth: 'Next Month', selectMonth: 'Select Month', selectYear: 'Select Year', toggleUtc: 'Toggle UTC Time', toggleDoy: 'Toggle Day of Year', dayOfMonthDayOfYear: 'Day of Month/Day of Year', now: 'Now', close: 'Close', markerLegend: 'Markers' },
            es: { prevMonth: 'Mes anterior', nextMonth: 'Mes siguiente', selectMonth: 'Seleccionar mes', selectYear: 'Seleccionar anio', toggleUtc: 'Cambiar hora UTC', toggleDoy: 'Cambiar dia del anio', dayOfMonthDayOfYear: 'Dia del mes/Dia del anio', now: 'Ahora', close: 'Cerrar', markerLegend: 'Marcadores' },
            fr: { prevMonth: 'Mois precedent', nextMonth: 'Mois suivant', selectMonth: 'Selectionner le mois', selectYear: 'Selectionner l annee', toggleUtc: 'Basculer heure UTC', toggleDoy: 'Basculer jour de l annee', dayOfMonthDayOfYear: 'Jour du mois/Jour de l annee', now: 'Maintenant', close: 'Fermer', markerLegend: 'Marqueurs' },
            de: { prevMonth: 'Vorheriger Monat', nextMonth: 'Naechster Monat', selectMonth: 'Monat auswaehlen', selectYear: 'Jahr auswaehlen', toggleUtc: 'UTC-Zeit umschalten', toggleDoy: 'Tag des Jahres umschalten', dayOfMonthDayOfYear: 'Tag des Monats/Tag des Jahres', now: 'Jetzt', close: 'Schliessen', markerLegend: 'Markierungen' },
            pt: { prevMonth: 'Mes anterior', nextMonth: 'Proximo mes', selectMonth: 'Selecionar mes', selectYear: 'Selecionar ano', toggleUtc: 'Alternar hora UTC', toggleDoy: 'Alternar dia do ano', dayOfMonthDayOfYear: 'Dia do mes/Dia do ano', now: 'Agora', close: 'Fechar', markerLegend: 'Marcadores' },
            it: { prevMonth: 'Mese precedente', nextMonth: 'Mese successivo', selectMonth: 'Seleziona mese', selectYear: 'Seleziona anno', toggleUtc: 'Attiva/disattiva ora UTC', toggleDoy: 'Attiva/disattiva giorno dell anno', dayOfMonthDayOfYear: 'Giorno del mese/Giorno dell anno', now: 'Adesso', close: 'Chiudi', markerLegend: 'Indicatori' },
            tr: { prevMonth: 'Onceki ay', nextMonth: 'Sonraki ay', selectMonth: 'Ay sec', selectYear: 'Yil sec', toggleUtc: 'UTC saatini degistir', toggleDoy: 'Yilin gununu degistir', dayOfMonthDayOfYear: 'Ayin gunu/Yilin gunu', now: 'Simdi', close: 'Kapat', markerLegend: 'Isaretler' },
        };

        const fallback = DateTimePicker.defaultSettings.labels;
        const base = localizedDefaults[lang] || fallback;
        const timeLabels = {
            en: { negative: 'Negative', milliseconds: 'Milliseconds', microseconds: 'Microseconds', nanosecondDigits: 'Nanoseconds', timezone: 'Time zone' },
            es: { negative: 'Negativo', milliseconds: 'Milisegundos', microseconds: 'Microsegundos', nanosecondDigits: 'Nanosegundos', timezone: 'Zona horaria' },
            fr: { negative: 'Negatif', milliseconds: 'Millisecondes', microseconds: 'Microsecondes', nanosecondDigits: 'Nanosecondes', timezone: 'Fuseau horaire' },
            de: { negative: 'Negativ', milliseconds: 'Millisekunden', microseconds: 'Mikrosekunden', nanosecondDigits: 'Nanosekunden', timezone: 'Zeitzone' },
            pt: { negative: 'Negativo', milliseconds: 'Milissegundos', microseconds: 'Microssegundos', nanosecondDigits: 'Nanossegundos', timezone: 'Fuso horario' },
            it: { negative: 'Negativo', milliseconds: 'Millisecondi', microseconds: 'Microsecondi', nanosecondDigits: 'Nanosecondi', timezone: 'Fuso orario' },
            tr: { negative: 'Negatif', milliseconds: 'Milisaniye', microseconds: 'Mikrosaniye', nanosecondDigits: 'Nanosaniye', timezone: 'Saat dilimi' },
        };
        return { ...fallback, ...base, ...(timeLabels[lang] || timeLabels.en), ...userLabels };
    }

    prepareConstraints() {
        const toDate = (value) => {
            if (value === null || value === undefined || value === '') return null;
            return this.parseDateLike(value);
        };

        this.minDate = toDate(this.settings.minDate);
        this.maxDate = toDate(this.settings.maxDate);

        this.disabledWeekdaySet = new Set(
            (Array.isArray(this.settings.disabledWeekdays) ? this.settings.disabledWeekdays : [])
                .map((d) => Number(d))
                .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        );

        this.disabledDateSet = new Set();
        const disabledDates = Array.isArray(this.settings.disabledDates) ? this.settings.disabledDates : [];
        for (const dateLike of disabledDates) {
            const parsed = toDate(dateLike);
            if (parsed) {
                this.disabledDateSet.add(this.toDateKey(parsed));
            }
        }
    }

    prepareMarkers() {
        this.markerMap = new Map();
        this.markerLegendItems = [];
        const seenLegendItems = new Set();
        const markers = Array.isArray(this.settings.markers) ? this.settings.markers : [];
        for (const marker of markers) {
            if (!marker || !marker.date) continue;
            const parsed = this.parseDateLike(marker.date);
            if (!parsed) continue;
            const normalizedMarker = {
                label: typeof marker.label === 'string' ? marker.label : '',
                tooltip: typeof marker.tooltip === 'string' ? marker.tooltip : '',
                color: typeof marker.color === 'string' ? marker.color : '',
                className: typeof marker.className === 'string' ? marker.className : '',
            };
            this.markerMap.set(this.toDateKey(parsed), normalizedMarker);

            if (normalizedMarker.label) {
                const legendKey = `${normalizedMarker.label}::${normalizedMarker.color}`;
                if (!seenLegendItems.has(legendKey)) {
                    this.markerLegendItems.push({ label: normalizedMarker.label, color: normalizedMarker.color });
                    seenLegendItems.add(legendKey);
                }
            }
        }
    }

    toDateKey(date) {
        return `${this.calYear(date)}-${String(this.calMonth(date) + 1).padStart(2, '0')}-${String(this.calDay(date)).padStart(2, '0')}`;
    }

    getLabel(key, fallback = '') {
        const value = this.settings.labels && typeof this.settings.labels[key] === 'string'
            ? this.settings.labels[key]
            : fallback;
        return value || fallback;
    }

    isDateDisabled(date) {
        const dateOnly = this.makeCalendarDate(this.calYear(date), this.calMonth(date), this.calDay(date));
        const minOnly = this.minDate ? this.makeCalendarDate(this.calYear(this.minDate), this.calMonth(this.minDate), this.calDay(this.minDate)) : null;
        const maxOnly = this.maxDate ? this.makeCalendarDate(this.calYear(this.maxDate), this.calMonth(this.maxDate), this.calDay(this.maxDate)) : null;

        if (minOnly && dateOnly < minOnly) return true;
        if (maxOnly && dateOnly > maxOnly) return true;
        if (this.disabledWeekdaySet.has(this.calWeekday(date))) return true;
        return this.disabledDateSet.has(this.toDateKey(date));
    }

    init(element) {
        this.createPicker(element);
        if (!this.settings.timeOnly) {
            this.populateDropdowns();
            this.renderCalendar();
        }
        this.bindEvents(element);

        if (this.utcToggle) {
            this.utcToggle.checked = !!this.settings.defaultToUTC;
        }

        if (this.settings.timeOnly) this.syncTimeControls();
        else this.syncSlidersFromDate();

        // Fix display for inline mode
        if (this.settings.mode === 'inline') {
            this.container.style.display = 'block';
            this.datetimePicker.style.display = 'block';
            this.datetimePicker.style.position = 'static';
        } else {
            this.container.style.display = 'none';
            this.datetimePicker.style.display = 'none';
            this.datetimePicker.parentElement.style.display = 'none';
        }

        this.toggleFeatures();
        this.updateAllSliderValues();
        this.updateSelectedDatetime();
        this.applyThemeVariables();
        if (this.portalRoot) this.observePortalAttachment();
    }

    applyThemeVariables() {
        if (!this.datetimePicker) return;

        // Apply themeVariables (raw CSS custom property overrides scoped to the picker)
        if (this.settings.themeVariables && typeof this.settings.themeVariables === 'object') {
            for (const [key, value] of Object.entries(this.settings.themeVariables)) {
                if (typeof key === 'string' && key.startsWith('--')) {
                    this.datetimePicker.style.setProperty(key, String(value));
                }
            }
        }

        // Map theme object properties to the CSS custom properties used by the stylesheet
        if (this.settings.theme && typeof this.settings.theme === 'object') {
            const theme = this.settings.theme;
            const el = this.datetimePicker;
            const map = {
                primaryColor:           '--dtp-primary',
                primaryHoverColor:      '--dtp-primary-hover',
                primaryTextColor:       '--dtp-primary-text',
                backgroundColor:        '--dtp-bg',
                navBackgroundColor:     '--dtp-nav-bg',
                hoverColor:             '--dtp-hover-bg',
                dowBackgroundColor:     '--dtp-header-bg',
                dowTextColor:           '--dtp-header-text',
                headerBackgroundColor:  '--dtp-header-bg',
                headerTextColor:        '--dtp-header-text',
                textColor:              '--dtp-text',
                textMuted:              '--dtp-text-muted',
                borderColor:            '--dtp-border',
                borderLightColor:       '--dtp-border-light',
                todayBorderColor:       '--dtp-today-border',
                sliderTrackColor:       '--dtp-slider-track',
                sliderThumbColor:       '--dtp-slider-thumb',
                width:                  '--dtp-width',
                cellSize:               '--dtp-cell-size',
            };
            for (const [prop, cssVar] of Object.entries(map)) {
                if (theme[prop]) el.style.setProperty(cssVar, theme[prop]);
            }
        }
    }

    createPicker(element) {
        const container = document.createElement('div');
        // Keep legacy class and add the documented container class used by CSS.
        container.classList.add('datetime-container', 'datetime-picker-container');
        container.style.display = 'none';

        container.innerHTML = `
        <div class="datetime-picker border rounded shadow" role="dialog" aria-hidden="true">
            ${this.settings.timeOnly ? '' : this.getControlsHTML()}
            ${this.settings.timeOnly ? '' : `<div class="dtp-calendar-section">
                ${this.getDOWHTML()}
                ${this.getCalendarHTML()}
            </div>`}
            ${this.getSelectedTimeHTML()}
            ${this.getSlidersHTML()}
            ${this.getTimezoneSelectHTML()}
            ${this.settings.timeOnly ? '' : this.getTogglesHTML()}
            ${this.getFooterHTML()}
        </div>
    `;

        if (this.portalRoot) {
            container.classList.add('dtp-popup-portal');
            container.style.left = '0px';
            container.style.top = '0px';
            this.portalRoot.appendChild(container);
        } else if (element.parentNode) {
            element.parentNode.insertBefore(container, element.nextSibling);
        }

        this.cacheElements(container);

        const themeClasses = this.getThemeClasses();
        if (this.datetimePicker) {
            if (themeClasses.length > 0) {
                this.datetimePicker.classList.add(...themeClasses);
            }
        }
    }

    getThemeClasses() {
        const raw = this.settings.themeClass;
        if (!raw) {
            return this.settings.useBootstrap ? ['dtp-theme-bootstrap'] : [];
        }
        if (Array.isArray(raw)) {
            return raw
                .map((item) => String(item || '').trim())
                .filter((item) => item.length > 0);
        }

        return String(raw)
            .split(/\s+/)
            .map((item) => item.trim())
            .filter((item) => item.length > 0);
    }

    getControlsHTML() {
        return `
    <div class="dtp-nav-section">
        <button type="button" class="dtp-nav-btn dtp-prev" id="prev-month" aria-label="${this.getLabel('prevMonth', 'Previous Month')}"></button>
        <div class="dtp-month-year">
            <select id="monthSelect" aria-label="${this.getLabel('selectMonth', 'Select Month')}"></select>
            <select id="yearSelect" aria-label="${this.getLabel('selectYear', 'Select Year')}"></select>
        </div>
        <button type="button" class="dtp-nav-btn dtp-next" id="next-month" aria-label="${this.getLabel('nextMonth', 'Next Month')}"></button>
    </div>
    `;
    }

    getDOWHTML() {
        const dowDiv = document.createElement('div');
        dowDiv.id = 'days-of-week';

        const formatter = new Intl.DateTimeFormat(this.settings.language, { weekday: this.settings.weekdayLabelFormat });
        const daysOfWeek = Array.from({ length: 7 }, (_, i) =>
            formatter.format(new Date(2023, 0, i + 1))
        );

        const first = this.settings.firstDayOfWeek;
        const rotatedDays = [...daysOfWeek.slice(first), ...daysOfWeek.slice(0, first)];

        for (const day of rotatedDays) {
            const dowCell = document.createElement('div');
            dowCell.textContent = day;
            dowCell.classList.add('dow-cell', 'day-name');
            dowDiv.appendChild(dowCell);
        }

        return dowDiv.outerHTML;
    }

    populateYearDropdown() {
        const currentYear = this.calYear(this.selectedDate);
        if (typeof this._yearRangeStart !== 'number' || typeof this._yearRangeEnd !== 'number') {
            const range = 20;
            this._yearRangeStart = currentYear - Math.floor(range / 2);
            this._yearRangeEnd = currentYear + Math.floor(range / 2);
        }

        this.ensureYearInRange(currentYear);
        this.renderYearOptions(currentYear);

        if (!this._yearDropdownListenerAttached) {
            this.yearSelect.addEventListener('change', (e) => this.handleYearSelection(e));
            this._yearDropdownListenerAttached = true;
        }
    }

    ensureYearInRange(year) {
        if (!Number.isInteger(year)) return;

        const range = 20;
        while (year > this._yearRangeEnd) {
            this._yearRangeStart += range;
            this._yearRangeEnd += range;
        }
        while (year < this._yearRangeStart) {
            this._yearRangeStart -= range;
            this._yearRangeEnd -= range;
        }
    }

    renderYearOptions(selectedYear) {
        const options = [];
        for (let year = this._yearRangeStart; year <= this._yearRangeEnd; year++) {
            options.push(`<option value="${year}"${year === selectedYear ? ' selected' : ''}>${year}</option>`);
        }
        this.yearSelect.innerHTML = options.join('');
        this.yearSelect.value = selectedYear;
    }

    handleYearSelection(event) {
        const selectedYear = parseInt(event.target.value, 10);
        if (selectedYear === this._yearRangeStart) {
            this.loadMoreYears('backward', selectedYear);
        } else if (selectedYear === this._yearRangeEnd) {
            this.loadMoreYears('forward', selectedYear);
        }
        this.setSelectedYMD(selectedYear, this.calMonth(this.selectedDate), this.calDay(this.selectedDate));
        this.syncDropdownsToSelected();
        this.renderCalendar();
        this.updateSelectedDatetime();
    }

    loadMoreYears(direction, selectedYear) {
        const range = 20;
        if (direction === 'forward') {
            this._yearRangeEnd += range;
        } else if (direction === 'backward') {
            this._yearRangeStart -= range;
        }
        this.renderYearOptions(selectedYear);
        this.yearSelect.value = selectedYear;
    }

    getCalendarHTML() {
        return `<div id="calendar" class="calendar dtp-calendar mb-3" role="grid" aria-label="Calendar"></div>`;
    }

    getSelectedTimeHTML() {
        const label = this.getDatetimeLabel();
        return this.settings.showSelectedDatetime
            ? `<div class="d-flex flex-row justify-content-between mb-1 dtp-selected-row">
                ${label ? `<label for="selected-datetime">${label}:</label>` : '<span></span>'}
                <input id="selected-datetime" class="text-end dtp-selected-datetime" aria-live="polite" aria-readonly="true" readonly disabled aria-disabled="true">
            </div>`
            : '';
    }

    getDatetimeLabel() {
        // Use datetimeLabel if explicitly set (even empty string suppresses label)
        if (typeof this.settings.datetimeLabel === 'string') {
            return this.settings.datetimeLabel;
        }
        const lang = (this.settings.language || 'en-US').split('-')[0];
        if (lang === 'en') return this.settings.dateOnly ? 'Date' : this.settings.timeOnly ? 'Time' : 'Day Time';
        return '';
    }

    getSliderLabel(type) {
        const locale = this.settings.language;
        if (this.settings.labels[type]) return this.settings.labels[type];
        switch (type) {
            case 'hours':    return this.getUnitLabel(locale, 'hour');
            case 'minutes':  return this.getUnitLabel(locale, 'minute');
            case 'seconds':  return this.getUnitLabel(locale, 'second');
            case 'nanoseconds': {
                const secondsLabel = this.getUnitLabel(locale, 'second');
                const nanoPrefix = this.getNanoPrefixFromPattern(locale, secondsLabel);
                return `${nanoPrefix}${secondsLabel}`;
            }
            default:
                return type;
        }
    }

    getUnitLabel(locale, unit) {
        try {
            let label = new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' })
                .formatToParts(1).filter(part => part.type === 'unit').map(part => part.value).join('').trim();
            if (label.length > 0) {
                label = label[0].toLocaleLowerCase(locale) + label.slice(1);
            }
            return label;
        } catch {
            return unit;
        }
    }

    getNanoPrefixFromPattern(locale, secondsLabel) {
        const first = secondsLabel[0] || '';
        return first === first.toLocaleUpperCase(locale) ? 'Nano' : 'nano';
    }

    getSlidersHTML() {
        const sliderContainerClass = 'slider-container sliders-container';
        if (this.settings.timeOnly) {
            const sign = this.settings.duration
                ? `<div class="dtp-time-sign"><label><input type="checkbox" data-dtp-unit="negative"> ${this.getLabel('negative', 'Negative')}</label></div>`
                : '';
            const controls = ['hours', 'minutes', 'seconds'].filter(unit => this.settings.sliders.includes(unit))
                .map(unit => {
                    const { min, max, step } = this.timeUnitLimits[unit];
                    return this.settings.timeOnlyControl === 'slider'
                        ? this.getSliderHTML(unit, this.getSliderLabel(unit), min, max, step)
                        : this.getNumberControlHTML(unit, this.getSliderLabel(unit), min, max, step);
                }).join('');
            return `<div class="${sliderContainerClass}">${sign}${controls}${this.getFractionControlHTML()}</div>`;
        }
        const sliders = this.settings.sliders.map(slider => {
            switch (slider) {
                case 'hours':
                case 'minutes':
                case 'seconds': {
                    const { min, max, step } = this.timeUnitLimits[slider];
                    return this.getSliderHTML(slider, this.getSliderLabel(slider), min, max, step);
                }
                case 'nanoseconds': return this.settings.fractionalDigits === null
                    ? this.getSliderHTML('nanoseconds', this.getSliderLabel('nanoseconds'), 0, 999999999)
                    : '';
                default:            return '';
            }
        }).join('');

        return `<div class="${sliderContainerClass}">${sliders}${this.getFractionControlHTML()}</div>`;
    }

    getFractionControlHTML() {
        const digits = this.settings.fractionalDigits;
        if (!digits || this.settings.dateOnly) return '';
        const units = [
            { name: 'milliseconds', fallback: 'Milliseconds' },
            { name: 'microseconds', fallback: 'Microseconds' },
            { name: 'nanosecondDigits', fallback: 'Nanoseconds' },
        ];
        return units.slice(0, Math.ceil(digits / 3)).map((unit, index) => {
            const step = 10 ** (3 - Math.min(3, digits - index * 3));
            const label = this.getLabel(unit.name, unit.fallback);
            const showValue = this.settings.showFractionSliderValues !== false;
            return `<div class="d-flex align-items-center mb-1 dtp-slider-row${showValue ? '' : ' dtp-slider-row--no-value'}">
                <label for="dtp-${unit.name}">${label}:</label>
                <input type="range" id="dtp-${unit.name}" data-dtp-unit="${unit.name}" min="0" max="${999 - (999 % step)}" step="${step}" value="0">
                ${showValue ? `<span class="slider-value dtp-slider-value" data-dtp-value="${unit.name}">000</span>` : ''}
            </div>`;
        }).join('');
    }

    getNumberControlHTML(unit, label, min, max, step) {
        return `<div class="d-flex align-items-center mb-1 dtp-slider-row dtp-slider-row--no-value">
            <label for="dtp-${unit}">${label}:</label>
            <input type="number" id="dtp-${unit}" data-dtp-unit="${unit}" min="${min}" max="${max}" step="${step}" inputmode="numeric">
        </div>`;
    }

    getSliderHTML(id, label, min, max, step = 1) {
        const valueMarkup = this.settings.showSliderValues
            ? `<span class="slider-value dtp-slider-value" id="${id}-value" data-dtp-value="${id}">0</span>`
            : '';
        return `
                <div class="d-flex align-items-center mb-1 dtp-slider-row${this.settings.showSliderValues ? '' : ' dtp-slider-row--no-value'}">
                        <label for="${id}">${label}:</label>
                        <input type="range" id="${id}" data-dtp-unit="${id}" value="0" min="${min}" max="${max}" step="${step}" aria-label="${label}">
                        ${valueMarkup}
                </div>
            `;
    }

    getTimezoneSelectHTML() {
        if (this.selectedTimezoneOffset === null) return '';
        const label = this.getLabel('timezone', 'Time zone');
        const options = this.timezoneOffsets.map(offset => {
            const sign = offset < 0 ? '-' : '+';
            const absolute = Math.abs(offset);
            const text = `UTC${sign}${String(Math.floor(absolute / 60)).padStart(2, '0')}:${String(absolute % 60).padStart(2, '0')}`;
            return `<option value="${offset}"${offset === this.selectedTimezoneOffset ? ' selected' : ''}>${text}</option>`;
        }).join('');
        return `<div class="dtp-timezone-row">
            <label for="dtp-timezone">${label}:</label>
            <select id="dtp-timezone" data-dtp-unit="timezone">${options}</select>
        </div>`;
    }

    getTogglesHTML() {
        const formCheckClass = this.settings.useBootstrap ? 'form-check form-switch' : '';
        const inputClass = this.settings.useBootstrap ? 'form-check-input' : '';
        const labelClass = this.settings.useBootstrap ? 'form-check-label' : '';
        const localLabel = this.getLocalizedLocalLabel();
        const utcLabel = this.getLocalizedUTCLabel();
        return `
                <div class="toggle-container justify-content-between w-100 dtp-toggle-container">
                    <div class="${formCheckClass}">
                        <input type="checkbox" id="utc-toggle" class="${inputClass}" aria-label="${this.getLabel('toggleUtc', 'Toggle UTC Time')}">
                        <label for="utc-toggle" class="${labelClass}" id="utc-toggle-label">${localLabel}/${utcLabel}</label>
                    </div>
                    <div class="${formCheckClass}">
                        <input type="checkbox" id="doy-toggle" class="${inputClass}" aria-label="${this.getLabel('toggleDoy', 'Toggle Day of Year')}">
                        <label for="doy-toggle" class="${labelClass}">${this.getLabel('dayOfMonthDayOfYear', 'Day of Month/Day of Year')}</label>
                    </div>
                </div>
            `;
    }

    getLocalizedLocalLabel() {
        try {
            const dtf = new Intl.DateTimeFormat(this.settings.language, { timeZoneName: 'short' });
            const parts = dtf.formatToParts(new Date());
            const tz = parts.find(p => p.type === 'timeZoneName');
            if (tz && tz.value && tz.value !== 'UTC') return tz.value;
        } catch {}
        return 'Local';
    }

    getLocalizedUTCLabel() {
        try {
            const dtf = new Intl.DateTimeFormat(this.settings.language, { timeZone: 'UTC', timeZoneName: 'short' });
            const parts = dtf.formatToParts(new Date());
            const tz = parts.find(p => p.type === 'timeZoneName');
            if (tz && tz.value) return tz.value;
        } catch {}
        return 'UTC';
    }

    getFooterHTML() {
        const markerLegendHTML = this.getMarkerLegendHTML();
        // Footer is shown if a button is enabled or marker legend is enabled and has marker labels.
        if (!this.settings.showNowButton && !this.settings.showCloseButton && !markerLegendHTML) return '';

        const nowBtnClass   = this.settings.useBootstrap ? 'btn btn-secondary' : 'btn';
        const closeBtnClass = this.settings.useBootstrap ? 'btn btn-primary'   : 'btn';
        const nowLabel = this.getLabel('now', 'Now');
        const closeLabel = this.getLabel('close', 'Close');
        const nowButtonHTML = this.settings.showNowButton
            ? `<button type="button" class="${nowBtnClass}" id="now-button" aria-label="${nowLabel}">${nowLabel}</button>`
            : '';
        const closeButtonHTML = this.settings.showCloseButton
            ? `<button type="button" class="${closeBtnClass}" id="close-button" aria-label="${closeLabel}">${closeLabel}</button>`
            : '';
        return `
        <div class="dtp-footer">
            ${nowButtonHTML}
            ${closeButtonHTML}
        </div>
        ${markerLegendHTML}
    `;
    }

    getMarkerLegendHTML() {
        if (!this.settings.showMarkerLegend) return '';
        if (!Array.isArray(this.markerLegendItems) || this.markerLegendItems.length === 0) return '';

        const maxItems = Number.isInteger(this.settings.markerLegendMaxItems)
            ? Math.max(1, this.settings.markerLegendMaxItems)
            : 6;
        const visibleItems = this.markerLegendItems.slice(0, maxItems);
        const remaining = this.markerLegendItems.length - visibleItems.length;
        const items = visibleItems.map((item) => {
            const swatchStyle = item.color ? ` style="background-color: ${item.color}"` : '';
            return `<span class="dtp-legend-item"><span class="dtp-legend-dot"${swatchStyle}></span>${item.label}</span>`;
        }).join('');
        const more = remaining > 0 ? `<span class="dtp-legend-item">+${remaining}</span>` : '';

        return `<div class="dtp-marker-legend" aria-label="${this.getLabel('markerLegend', 'Markers')}">${items}${more}</div>`;
    }

    getDateDisabledReason(date) {
        const dateOnly = this.makeCalendarDate(this.calYear(date), this.calMonth(date), this.calDay(date));
        const minOnly = this.minDate ? this.makeCalendarDate(this.calYear(this.minDate), this.calMonth(this.minDate), this.calDay(this.minDate)) : null;
        const maxOnly = this.maxDate ? this.makeCalendarDate(this.calYear(this.maxDate), this.calMonth(this.maxDate), this.calDay(this.maxDate)) : null;

        if (minOnly && dateOnly < minOnly) return 'beforeMinDate';
        if (maxOnly && dateOnly > maxOnly) return 'afterMaxDate';
        if (this.disabledWeekdaySet.has(this.calWeekday(date))) return 'disabledWeekday';
        if (this.disabledDateSet.has(this.toDateKey(date))) return 'disabledDate';
        return 'disabled';
    }

    cacheElements(container) {
        this.container = container;
        this.datetimePicker = container.querySelector('.datetime-picker');
        this.monthSelect = container.querySelector('#monthSelect');
        this.yearSelect  = container.querySelector('#yearSelect');
        this.calendar    = container.querySelector('#calendar');

        this.hoursSlider       = this.settings.sliders.includes('hours')       ? container.querySelector('#hours')       : null;
        this.minutesSlider     = this.settings.sliders.includes('minutes')     ? container.querySelector('#minutes')     : null;
        this.secondsSlider     = this.settings.sliders.includes('seconds')     ? container.querySelector('#seconds')     : null;
        this.nanosecondsSlider = this.settings.sliders.includes('nanoseconds') ? container.querySelector('#nanoseconds') : null;
        this.fractionControls = {};
        for (const unit of ['milliseconds', 'microseconds', 'nanosecondDigits']) {
            this.fractionControls[unit] = container.querySelector(`[data-dtp-unit="${unit}"]`);
        }
        this.timeControls = {};
        if (this.settings.timeOnly) {
            for (const unit of ['negative', 'hours', 'minutes', 'seconds']) {
                this.timeControls[unit] = container.querySelector(`[data-dtp-unit="${unit}"]`);
            }
        }
        this.sliderValueElements = {
            hours: container.querySelector('#hours-value'),
            minutes: container.querySelector('#minutes-value'),
            seconds: container.querySelector('#seconds-value'),
            nanoseconds: container.querySelector('#nanoseconds-value'),
        };

        this.utcToggle       = container.querySelector('#utc-toggle');
        this.dowDiv          = container.querySelector('#days-of-week');
        this.doyToggle       = container.querySelector('#doy-toggle');
        this.selectedDatetime = this.settings.showSelectedDatetime ? container.querySelector('#selected-datetime') : null;
        this.closeBtn        = this.settings.showCloseButton ? container.querySelector('#close-button') : null;
        this.timezoneSelect  = container.querySelector('[data-dtp-unit="timezone"]');
    }

    bindEvents(element) {
        if (element) {
            this.boundHandleTriggerClick = (e) => this.togglePicker(e);
            element.addEventListener('click', this.boundHandleTriggerClick);
        }

        if (this.settings.closeOnClickOutside && this.settings.mode !== 'inline') {
            this.boundHandleDocumentClick = (e) => this.handleDocumentClick(e);
            // Capture runs before picker handlers redraw the calendar or triggers stop propagation.
            document.addEventListener('click', this.boundHandleDocumentClick, true);
        }

        if (this.settings.timeOnly) {
            for (const unit of ['hours', 'minutes', 'seconds']) {
                if (this.timeControls[unit]) this.timeControls[unit].addEventListener('input', () => this.handleTimeControlInput(unit));
            }
            if (this.timeControls.negative) {
                this.timeControls.negative.addEventListener('change', () => this.handleTimeControlInput('negative'));
            }
        } else {
            this.bindDateEvents();
        }

        for (const [unit, control] of Object.entries(this.fractionControls)) {
            if (control) control.addEventListener('input', () => this.handleFractionInput(unit));
        }

        if (this.timezoneSelect) {
            this.timezoneSelect.addEventListener('change', () => {
                if (this.timezoneSelect.value === '' || !this.setTimezoneOffset(Number(this.timezoneSelect.value))) {
                    this.timezoneSelect.value = String(this.selectedTimezoneOffset);
                    console.warn('DateTimePicker: invalid timezone selection.');
                }
            });
        }

        if (this.settings.showNowButton) {
            const nowButton = this.container.querySelector('#now-button');
            nowButton.addEventListener('click', () => this.setToNow());
        }

        if (this.settings.showCloseButton) {
            this.closeBtn.addEventListener('click', (e) => this.togglePicker(e));
        }
    }

    bindDateEvents() {
        this.monthSelect.addEventListener('change', () => this.updateCalendarDate());
        this.yearSelect.addEventListener('change',  () => this.updateCalendarDate());
        this.yearSelect.addEventListener('input',   (e) => this.handleYearInputChange(e));

        const prevMonthButton = this.container.querySelector('#prev-month');
        const nextMonthButton = this.container.querySelector('#next-month');
        prevMonthButton.addEventListener('click', () => this.changeMonth(-1));
        nextMonthButton.addEventListener('click', () => this.changeMonth(1));

        if (this.hoursSlider)       this.hoursSlider.addEventListener('input',       () => this.handleSliderInput('hours'));
        if (this.minutesSlider)     this.minutesSlider.addEventListener('input',     () => this.handleSliderInput('minutes'));
        if (this.secondsSlider)     this.secondsSlider.addEventListener('input',     () => this.handleSliderInput('seconds'));
        if (this.nanosecondsSlider) this.nanosecondsSlider.addEventListener('input', () => this.handleSliderInput('nanoseconds'));

        this.utcToggle.addEventListener('change', () => {
            this.syncSlidersFromDate();
            // Toggling UTC should only change the displayed clock values, not shift the underlying timestamp.
            this.updateAllSliderValues();
            this.updateUtcToggleLabel();
            // The active timezone changed, so the same instant may map to a different
            // calendar day/month/year. Re-sync the headers and calendar so the
            // highlighted day and output string reflect the newly active timezone.
            this.populateYearDropdown();
            this.syncDropdownsToSelected();
            this.renderCalendar();
            this.updateSelectedDatetime();
        });

        this.doyToggle.addEventListener('change', () => this.renderCalendar());

        this.calendar.addEventListener('click', (e) => this.handleDateSelection(e));
        this.calendar.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Enter') this.handleDateSelection(e);
        });
    }

    handleDocumentClick(event) {
        if (!this.isPickerVisible()) return;

        const clickTarget = event.target;
        // The event path is fixed at dispatch, so it still contains the picker after a
        // handler (such as a day selection) re-renders and detaches the clicked element.
        const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
        if (path.length) {
            if (path.includes(this.container) || path.includes(this.triggerElement)) return;
        } else if (this.container.contains(clickTarget) || this.triggerElement.contains(clickTarget)) {
            return;
        }

        this.closePicker();
    }

    setToNow() {
        const now = new Date();
        if (this.settings.timeOnly) {
            const parts = {
                negative: false, hours: now.getHours(), minutes: now.getMinutes(), seconds: now.getSeconds(),
                fractionalSeconds: String(now.getMilliseconds()).padStart(3, '0') + '000000',
            };
            if (!this.setTimeParts(parts)) console.warn('DateTimePicker: current time is outside the configured limits.');
            return;
        }

        if (this.settings.nowSetsTime) {
            // Copy the full instant, then optionally strip the time for date-only mode.
            this.selectedDate = new Date(now);
            this.setFractionalSecondsFromValue(now, now);
            if (this.settings.dateOnly) {
                this.clearTime(this.selectedDate);
                this.fractionalSeconds = '000000000';
            }
        } else {
            // Only move to today's calendar day, preserving the current time-of-day.
            this.setSelectedYMD(this.calYear(now), this.calMonth(now), this.calDay(now));
            if (this.settings.dateOnly) {
                this.clearTime(this.selectedDate);
            }
        }

        this.syncSlidersFromDate();
        this.syncDropdownsToSelected();

        this.renderCalendar();
        this.populateYearDropdown();
        this.updateSelectedDatetime();
    }

    changeMonth(delta) {
        this.setSelectedYMD(this.calYear(this.selectedDate), this.calMonth(this.selectedDate) + delta, this.calDay(this.selectedDate));
        this.populateYearDropdown();
        this.syncDropdownsToSelected();
        this.renderCalendar();
        this.updateSelectedDatetime();
    }

    handleYearInputChange(event) {
        const year = parseInt(event.target.value, 10);
        if (!isNaN(year)) {
            this.setSelectedYMD(year, this.calMonth(this.selectedDate), this.calDay(this.selectedDate));
            this.syncDropdownsToSelected();
            this.renderCalendar();
            this.updateSelectedDatetime();
        }
    }

    togglePicker(event) {
        if (event && typeof event.stopPropagation === 'function') {
            event.stopPropagation();
        }

        if (this.settings.mode === 'inline') return;

        if (!this.isPickerVisible()) {
            this.openPicker();
            return;
        }

        this.closePicker();
    }

    isPickerVisible() {
        return this.datetimePicker && this.datetimePicker.style.display === 'block';
    }

    openPicker() {
        if (this.portalRoot && (!this.triggerElement.isConnected || !this.portalRoot.isConnected)) {
            this.destroy();
            return;
        }
        this.syncFromInputValue();
        if (!this.portalRoot) this.positionPicker(this.triggerElement);
        this.datetimePicker.style.display = 'block';
        this.datetimePicker.parentElement.style.display = 'block';
        this.datetimePicker.setAttribute('aria-hidden', 'false');
        if (this.portalRoot) this.startPortalTracking();
    }

    closePicker() {
        this.stopPortalTracking();
        this.datetimePicker.style.display = 'none';
        this.datetimePicker.parentElement.style.display = 'none';
        this.datetimePicker.setAttribute('aria-hidden', 'true');
    }

    observePortalAttachment() {
        this.portalAttachmentObserver = new MutationObserver(() => {
            if (!this.triggerElement.isConnected || !this.portalRoot.isConnected) this.destroy();
        });
        this.portalAttachmentObserver.observe(document.documentElement, { childList: true, subtree: true });
        this.portalDialog = this.triggerElement.closest('.modal');
        if (this.portalDialog) {
            this.boundPortalDialogHidden = () => this.closePicker();
            this.portalDialog.addEventListener('hidden.bs.modal', this.boundPortalDialogHidden);
        }
    }

    startPortalTracking() {
        if (!this.boundPortalPosition) {
            this.boundPortalPosition = () => this.schedulePortalPosition();
            window.addEventListener('scroll', this.boundPortalPosition, true);
            window.addEventListener('resize', this.boundPortalPosition);
            const anchor = this.getPortalAnchor();
            if (typeof window.ResizeObserver === 'function') {
                this.portalResizeObserver = new window.ResizeObserver(this.boundPortalPosition);
                this.portalResizeObserver.observe(this.triggerElement);
                if (anchor !== this.triggerElement) this.portalResizeObserver.observe(anchor);
                this.portalResizeObserver.observe(this.datetimePicker);
            } else {
                this.portalContentObserver = new MutationObserver(this.boundPortalPosition);
                this.portalContentObserver.observe(this.datetimePicker, { childList: true, subtree: true, characterData: true });
            }
        }
        this.positionPortal();
    }

    // Observer and scroll notifications only queue one positioning pass per frame;
    // writing geometry inside a ResizeObserver callback causes undelivered-notification loops.
    schedulePortalPosition() {
        if (this.portalFrame) return;
        const run = () => {
            this.portalFrame = null;
            if (this.boundPortalPosition) this.positionPortal();
        };
        if (typeof window.requestAnimationFrame === 'function') {
            this.portalFrameCancel = window.cancelAnimationFrame.bind(window);
            this.portalFrame = window.requestAnimationFrame(run);
        } else {
            this.portalFrameCancel = window.clearTimeout.bind(window);
            this.portalFrame = window.setTimeout(run, 16);
        }
    }

    stopPortalTracking() {
        if (this.portalFrame) {
            this.portalFrameCancel(this.portalFrame);
            this.portalFrame = null;
        }
        if (this.boundPortalPosition) {
            window.removeEventListener('scroll', this.boundPortalPosition, true);
            window.removeEventListener('resize', this.boundPortalPosition);
            this.boundPortalPosition = null;
        }
        if (this.portalResizeObserver) {
            this.portalResizeObserver.disconnect();
            this.portalResizeObserver = null;
        }
        if (this.portalContentObserver) {
            this.portalContentObserver.disconnect();
            this.portalContentObserver = null;
        }
    }

    getPortalAnchor() {
        const anchor = this.settings.anchorElement;
        return anchor && anchor.isConnected ? anchor : this.triggerElement;
    }

    setPortalStyle(element, property, value) {
        if (element.style[property] !== value) element.style[property] = value;
    }

    positionPortal() {
        if (!this.triggerElement.isConnected || !this.portalRoot.isConnected) {
            this.destroy();
            return;
        }
        const margin = 8;
        const gap = 4;
        const popup = this.datetimePicker;
        const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
        const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
        const anchorRect = this.getPortalAnchor().getBoundingClientRect();
        const scaleOf = (rendered, layout) => (layout ? Math.round((rendered / layout) * 100) / 100 || 1 : 1);
        let popupRect = popup.getBoundingClientRect();
        const scaleX = scaleOf(popupRect.width, popup.offsetWidth);
        const scaleY = scaleOf(popupRect.height, popup.offsetHeight);
        this.setPortalStyle(popup, 'maxWidth', `${Math.floor(Math.max(0, viewportWidth - margin * 2) / scaleX)}px`);
        popupRect = popup.getBoundingClientRect();
        // Measure without writing. A constrained popup reports its content height through integer
        // scrollHeight, so hysteresis keeps it from toggling against its own rounded max-height.
        const constrained = popup.style.maxHeight !== '';
        const naturalHeight = constrained
            ? (popup.scrollHeight + popup.offsetHeight - popup.clientHeight) * scaleY
            : popupRect.height;
        const below = Math.max(0, viewportHeight - anchorRect.bottom - margin - gap);
        const above = Math.max(0, anchorRect.top - margin - gap);
        const placement = this.settings.placement;
        const preferAbove = placement === 'above';
        const preferred = preferAbove ? above : below;
        const other = preferAbove ? below : above;
        // Explicit placements keep their side while it offers usable room, scrolling locally if needed.
        const usable = placement !== 'auto' && preferred >= Math.min(naturalHeight, 160);
        const useAbove = !usable && naturalHeight > preferred && other > preferred ? !preferAbove : preferAbove;
        const available = useAbove ? above : below;
        const needsLimit = constrained ? naturalHeight > available - scaleY : naturalHeight > available + 0.5;
        const limit = Math.floor(available / scaleY);
        this.setPortalStyle(popup, 'maxHeight', needsLimit ? `${limit}px` : '');
        const height = needsLimit ? Math.min(naturalHeight, limit * scaleY) : naturalHeight;
        const left = Math.max(margin, Math.min(anchorRect.left, viewportWidth - margin - popupRect.width));
        const top = Math.max(margin, Math.min(useAbove ? anchorRect.top - gap - height : anchorRect.bottom + gap,
            viewportHeight - margin - height));
        const portalRect = this.container.getBoundingClientRect();
        const currentLeft = parseFloat(this.container.style.left) || 0;
        const currentTop = parseFloat(this.container.style.top) || 0;
        const round = value => `${Math.round(value * 100) / 100}px`;
        this.setPortalStyle(this.container, 'left', round(currentLeft + (left - portalRect.left) / scaleX));
        this.setPortalStyle(this.container, 'top', round(currentTop + (top - portalRect.top) / scaleY));
        const side = useAbove ? 'above' : 'below';
        if (this.container.dataset.dtpPlacement !== side) this.container.dataset.dtpPlacement = side;
    }

    syncFromInputValue() {
        if (this.settings.mode !== 'input' || !(this.triggerElement instanceof HTMLInputElement)) {
            return;
        }

        if (this.triggerElement.value === this.lastRenderedInputValue) return;

        if (this.settings.timeOnly) {
            const parts = this.parseTimeParts(this.triggerElement.value);
            if (parts) this.setTimeParts(parts);
            return;
        }

        const parsed = this.parseDateLike(this.triggerElement.value);
        if (!parsed) {
            return;
        }

        this.selectedDate = new Date(parsed);
        this.setFractionalSecondsFromValue(this.triggerElement.value, parsed);
        this.syncSlidersFromDate();
        this.populateYearDropdown();

        this.syncDropdownsToSelected();
        this.renderCalendar();
        this.updateSelectedDatetime();
        this.updateAllSliderValues();
    }

    positionPicker(trigger) {
        const parent = trigger.parentElement;
        if (parent && window.getComputedStyle(parent).position === 'static') {
            parent.style.position = 'relative';
        }
    }

    populateDropdowns() {
        this.populateMonthDropdown();
        this.populateYearDropdown();
    }

    populateMonthDropdown() {
        const months = this.getMonthNames();
        this.monthSelect.innerHTML = months
            .map((month, index) => `<option value="${index}">${month}</option>`)
            .join('');
        this.monthSelect.value = this.calMonth(this.selectedDate);
    }

    getMonthNames() {
        return Array.from({ length: 12 }, (_, i) =>
            new Date(2023, i).toLocaleString(this.settings.language, { month: this.settings.monthLabelFormat })
        );
    }

    renderCalendar() {
        const year  = this.calYear(this.selectedDate);
        const month = this.calMonth(this.selectedDate);
        const firstDay    = this.calWeekday(this.makeCalendarDate(year, month, 1));
        const daysInMonth = this.isUtcMode()
            ? new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
            : new Date(year, month + 1, 0).getDate();

        this.calendar.innerHTML = '';
        const fragment = document.createDocumentFragment();

        const emptyCells = (firstDay - this.settings.firstDayOfWeek + 7) % 7;
        for (let i = 0; i < emptyCells; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.setAttribute('role', 'presentation');
            fragment.appendChild(emptyCell);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            fragment.appendChild(this.createDayCell(this.makeCalendarDate(year, month, day), day));
        }

        this.calendar.appendChild(fragment);
    }

    syncSlidersFromDate(date = this.selectedDate) {
        if (!(date instanceof Date) || isNaN(date.getTime())) return;
        if (this.settings.dateOnly) return;

        const useUTC = this.utcToggle ? this.utcToggle.checked : !!this.settings.defaultToUTC;
        if (this.hoursSlider) {
            this.hoursSlider.value = useUTC ? date.getUTCHours() : date.getHours();
        }
        if (this.minutesSlider) {
            this.minutesSlider.value = useUTC ? date.getUTCMinutes() : date.getMinutes();
        }
        if (this.secondsSlider) {
            this.secondsSlider.value = useUTC ? date.getUTCSeconds() : date.getSeconds();
        }
        if (this.nanosecondsSlider) {
            this.nanosecondsSlider.value = Number(this.fractionalSeconds);
        }
        this.syncFractionControl();
    }

    createDayCell(date, day) {
        const cell = document.createElement('div');
        cell.classList.add('day-cell');
        cell.setAttribute('role', 'gridcell');


        const isSelected = this.isSameDate(date, this.selectedDate);
        const isDisabled = this.isDateDisabled(date);
        const marker = this.markerMap.get(this.toDateKey(date));

        cell.textContent = this.doyToggle.checked ? this.getDayOfYear(date) : day;
        cell.dataset.date = this.toDateKey(date);

        if (isSelected) {
            cell.classList.add('selected');
            cell.setAttribute('aria-selected', 'true');
        } else {
            cell.setAttribute('aria-selected', 'false');
        }

        if (isDisabled) {
            cell.classList.add('disabled');
            cell.setAttribute('aria-disabled', 'true');
            cell.tabIndex = -1;
        } else {
            cell.setAttribute('aria-disabled', 'false');
            cell.tabIndex = 0;
        }

        if (marker) {
            cell.classList.add('has-marker');
            if (marker.className) {
                cell.classList.add(marker.className);
            }
            if (marker.tooltip) {
                cell.title = marker.tooltip;
            } else if (marker.label) {
                cell.title = marker.label;
            }

            const markerDot = document.createElement('span');
            markerDot.classList.add('day-marker-dot');
            markerDot.setAttribute('aria-hidden', 'true');
            if (marker.color) {
                markerDot.style.backgroundColor = marker.color;
            }
            cell.appendChild(markerDot);
        }

        return cell;
    }

    getDayOfYear(date) {
        if (this.isUtcMode()) {
            const start = Date.UTC(date.getUTCFullYear(), 0, 1);
            const current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
            return Math.floor((current - start) / 86400000) + 1;
        }
        const start = new Date(date.getFullYear(), 0, 1);
        const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        return Math.floor((current - start) / 86400000) + 1;
    }

    handleDateSelection(event) {
        const cell = event.target.closest('.day-cell');
        if (!cell) return;

        if (cell.classList.contains('disabled')) {
            if (this.settings.onInvalidSelect) {
                const [year, month, day] = cell.dataset.date.split('-').map(Number);
                const invalidDate = this.makeCalendarDate(year, month - 1, day);
                this.settings.onInvalidSelect({
                    date: invalidDate,
                    reason: this.getDateDisabledReason(invalidDate),
                    cell,
                });
            }
            return;
        }

        const [year, month, day] = cell.dataset.date.split('-').map(Number);
        this.setSelectedYMD(year, month - 1, day);
        if (this.settings.dateOnly) {
            this.clearTime(this.selectedDate);
        }
        this.renderCalendar();
        this.updateSelectedDatetime();

        if (this.settings.onSelect) this.settings.onSelect(new Date(this.selectedDate), this.getFractionalSeconds());
    }

    updateCalendarDate() {
        const year  = parseInt(this.yearSelect.value, 10);
        const month = parseInt(this.monthSelect.value, 10);
        if (Number.isNaN(year) || Number.isNaN(month)) return;
        this.setSelectedYMD(year, month, this.calDay(this.selectedDate));
        if (this.settings.dateOnly) {
            this.clearTime(this.selectedDate);
        }
        this.renderCalendar();
        this.updateSelectedDatetime();
    }

    formatUTCString(date) {
        const sliders = this.settings.sliders || [];
        const pad = (n, w = 2) => String(n).padStart(w, '0');

        const yyyy = date.getUTCFullYear();
        const mo   = pad(date.getUTCMonth() + 1);
        const dd   = pad(date.getUTCDate());
        let result = `${yyyy}-${mo}-${dd}`;

        const hasHours   = sliders.includes('hours');
        const hasMinutes = sliders.includes('minutes');
        const hasSeconds = sliders.includes('seconds');
        const hasNano    = sliders.includes('nanoseconds');

        if (hasHours || hasMinutes || hasSeconds || hasNano) {
            result += `T${pad(date.getUTCHours())}`;
            if (hasMinutes || hasSeconds || hasNano) {
                result += `:${pad(date.getUTCMinutes())}`;
                if (hasSeconds || hasNano) {
                    result += `:${pad(date.getUTCSeconds())}`;
                    if (hasNano) {
                        result += `.${pad(date.getUTCMilliseconds(), 3)}`;
                    }
                }
            }
            const appendZ = this.settings.utcSuffix === null
                ? !this.settings.defaultToUTC
                : this.settings.utcSuffix !== false;
            if (appendZ) result += 'Z';
        }

        return result;
    }

    updateSelectedDatetime() {
        if (this.settings.timeOnly) {
            this.updateTimeDisplay();
            return;
        }
        const date = new Date(this.selectedDate);

        if (this.settings.dateOnly) {
            this.clearTime(date);
            this.fractionalSeconds = '000000000';
            const dateString = this.toDateKey(date);
            this.selectedDate = new Date(date);
            this.syncFractionControl();

            if (this.settings.showSelectedDatetime && this.selectedDatetime) {
                this.selectedDatetime.value = dateString;
            }

            if (this.settings.mode === 'input') {
                this.triggerElement.value = dateString;
                this.lastRenderedInputValue = this.triggerElement.value;
            }

            if (this.settings.onChange) this.settings.onChange(new Date(date), this.getFractionalSeconds());
            this.updateAllSliderValues();
            return;
        }

        const useUTC = this.utcToggle ? this.utcToggle.checked : !!this.settings.defaultToUTC;
        if (this.nanosecondsSlider) {
            this.fractionalSeconds = String(this.nanosecondsSlider.value).padStart(9, '0');
        }
        if (useUTC) {
            if (this.hoursSlider)       date.setUTCHours(this.hoursSlider.value);
            if (this.minutesSlider)     date.setUTCMinutes(this.minutesSlider.value);
            if (this.secondsSlider)     date.setUTCSeconds(this.secondsSlider.value);
            if (this.nanosecondsSlider) date.setUTCMilliseconds(this.nanosecondsSlider.value / 1e6);
        } else {
            if (this.hoursSlider)       date.setHours(this.hoursSlider.value);
            if (this.minutesSlider)     date.setMinutes(this.minutesSlider.value);
            if (this.secondsSlider)     date.setSeconds(this.secondsSlider.value);
            if (this.nanosecondsSlider) date.setMilliseconds(this.nanosecondsSlider.value / 1e6);
        }

        let datetimeString = useUTC
            ? this.formatUTCString(date)
            : (this.settings.dateTimeFormat
                ? date.toLocaleString(this.settings.language, this.settings.dateTimeFormat)
                : date.toLocaleString(this.settings.language));
        if (this.settings.fractionalDigits !== null) {
            const pad = (value, width = 2) => String(value).padStart(width, '0');
            const part = name => date[`${useUTC ? 'getUTC' : 'get'}${name}`]();
            datetimeString = `${part('FullYear')}-${pad(part('Month') + 1)}-${pad(part('Date'))}` +
                `${useUTC ? 'T' : ' '}${pad(part('Hours'))}:${pad(part('Minutes'))}:${pad(part('Seconds'))}`;
            if (this.settings.fractionalDigits) datetimeString += `.${this.fractionalSeconds.slice(0, this.settings.fractionalDigits)}`;
            if (useUTC && (this.settings.utcSuffix === true || (this.settings.utcSuffix === null && !this.settings.defaultToUTC))) datetimeString += 'Z';
        }

        this.selectedDate = new Date(date);
        this.syncFractionControl();

        if (this.settings.showSelectedDatetime && this.selectedDatetime) {
            this.selectedDatetime.value = datetimeString;
        }

        this.updateUtcToggleLabel();

        if (this.settings.mode === 'input') {
            this.triggerElement.value = datetimeString;
            this.lastRenderedInputValue = this.triggerElement.value;
        }

        if (this.settings.onChange) this.settings.onChange(date, this.getFractionalSeconds());
        this.updateAllSliderValues();
    }

    updateUtcToggleLabel() {
        const label = this.container.querySelector('#utc-toggle-label');
        if (!label || !this.utcToggle) return;
        const localLabel = this.getLocalizedLocalLabel();
        const utcLabel   = this.getLocalizedUTCLabel();
        label.textContent = this.utcToggle.checked
            ? `${utcLabel}/${localLabel}`
            : `${localLabel}/${utcLabel}`;
    }

    toggleFeatures() {
        if (!this.settings.showCalendar && this.calendar) this.calendar.style.display = 'none';
        if (!this.settings.showDaysOfWeek && this.dowDiv) this.dowDiv.style.display = 'none';
        const sliderContainer = this.container.querySelector('.slider-container');
        if (!this.settings.showSliders && sliderContainer) sliderContainer.style.display = 'none';

        if (!this.settings.showUtcToggle && this.utcToggle && this.utcToggle.parentElement) {
            this.utcToggle.parentElement.style.display = 'none';
        }
        if (!this.settings.showDoyToggle && this.doyToggle && this.doyToggle.parentElement) {
            this.doyToggle.parentElement.style.display = 'none';
        }
        // Hide entire toggle container if both are off
        if (!this.settings.showUtcToggle && !this.settings.showDoyToggle) {
            const toggleContainer = this.container.querySelector('.toggle-container');
            if (toggleContainer) toggleContainer.style.display = 'none';
        }

        // Hide the selected-datetime row when showSelectedDatetime is false
        if (!this.settings.showSelectedDatetime) {
            const dtInput = this.container.querySelector('#selected-datetime');
            if (dtInput && dtInput.closest('.d-flex')) {
                dtInput.closest('.d-flex').style.display = 'none';
            }
        }
    }

    isSameDate(date1, date2) {
        return (
            this.calYear(date1)  === this.calYear(date2)  &&
            this.calMonth(date1) === this.calMonth(date2) &&
            this.calDay(date1)   === this.calDay(date2)
        );
    }

    handleSliderInput(type) {
        this.updateSliderValue(type);
        this.updateSelectedDatetime();
    }

    syncFractionControl() {
        if (!this.fractionControls) return;
        const units = ['milliseconds', 'microseconds', 'nanosecondDigits'];
        for (const [index, unit] of units.entries()) {
            const control = this.fractionControls[unit];
            if (!control) continue;
            const value = Number(this.fractionalSeconds.slice(index * 3, index * 3 + 3));
            control.value = Math.floor(value / Number(control.step)) * Number(control.step);
            const readout = this.container.querySelector(`[data-dtp-value="${unit}"]`);
            if (readout) readout.textContent = String(control.value).padStart(3, '0');
        }
    }

    handleFractionInput(unit) {
        const index = ['milliseconds', 'microseconds', 'nanosecondDigits'].indexOf(unit);
        const control = this.fractionControls[unit];
        if (index < 0 || !control || !control.validity.valid) return;
        const offset = index * 3;
        const fraction = this.fractionalSeconds.slice(0, offset) + String(control.value).padStart(3, '0') +
            this.fractionalSeconds.slice(offset + 3);
        if (this.settings.timeOnly) {
            this.timeParts.fractionalSeconds = fraction;
            this.fractionalSeconds = fraction;
            this.preserveInvalidTimeInput = false;
            this.syncFractionControl();
            this.updateTimeDisplay();
            return;
        }
        this.fractionalSeconds = fraction;
        this.selectedDate.setMilliseconds(Number(fraction.slice(0, 3)));
        if (this.nanosecondsSlider) this.nanosecondsSlider.value = Number(fraction);
        this.updateSelectedDatetime();
    }

    parseTimeParts(value) {
        if (typeof value !== 'string') return null;
        const match = value.trim().match(/^([+-])?(\d+):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/);
        if (!match) return null;
        const parts = {
            negative: match[1] === '-', hours: Number(match[2]), minutes: Number(match[3]),
            seconds: Number(match[4] || 0), fractionalSeconds: (match[5] || '').padEnd(9, '0'),
        };
        return this.validTimeParts(parts) ? parts : null;
    }

    validTimeParts(parts) {
        if (!parts || typeof parts.negative !== 'boolean' || (parts.negative && !this.settings.duration) ||
            typeof parts.fractionalSeconds !== 'string' || !/^\d{9}$/.test(parts.fractionalSeconds)) return false;
        return ['hours', 'minutes', 'seconds'].every(unit => {
            const value = parts[unit];
            const { min, max, step } = this.timeUnitLimits[unit];
            return Number.isSafeInteger(value) && value >= min && value <= max && (value - min) % step === 0;
        });
    }

    getTimeParts() {
        return this.settings.timeOnly ? { ...this.timeParts } : null;
    }

    setTimeParts(parts) {
        if (!this.settings.timeOnly || !this.validTimeParts(parts)) return false;
        this.timeParts = {
            negative: parts.negative, hours: parts.hours, minutes: parts.minutes,
            seconds: parts.seconds, fractionalSeconds: parts.fractionalSeconds,
        };
        this.fractionalSeconds = parts.fractionalSeconds;
        this.preserveInvalidTimeInput = false;
        this.syncTimeControls();
        this.updateTimeDisplay();
        return true;
    }

    syncTimeControls() {
        if (!this.timeControls) return;
        for (const unit of ['hours', 'minutes', 'seconds']) {
            if (this.timeControls[unit]) this.timeControls[unit].value = String(this.timeParts[unit]);
        }
        if (this.timeControls.negative) this.timeControls.negative.checked = this.timeParts.negative;
        this.updateAllSliderValues();
        this.syncFractionControl();
    }

    handleTimeControlInput(unit) {
        const control = this.timeControls[unit];
        if (unit !== 'negative' && (!/^\d+$/.test(control.value) || !control.validity.valid)) return;
        const parts = {
            ...this.timeParts,
            [unit]: unit === 'negative' ? control.checked : Number(control.value),
        };
        if (!this.validTimeParts(parts)) return;
        this.timeParts = parts;
        this.preserveInvalidTimeInput = false;
        this.updateSliderValue(unit);
        this.updateTimeDisplay();
    }

    updateTimeDisplay() {
        const parts = this.timeParts;
        const pad = value => String(value).padStart(2, '0');
        const digits = this.settings.fractionalDigits ?? 0;
        const value = `${parts.negative ? '-' : ''}${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}` +
            (digits ? `.${parts.fractionalSeconds.slice(0, digits)}` : '');
        if (this.selectedDatetime) this.selectedDatetime.value = value;
        if (this.settings.mode === 'input' && !this.preserveInvalidTimeInput) {
            this.triggerElement.value = value;
            this.lastRenderedInputValue = this.triggerElement.value;
        }
        if (!this.preserveInvalidTimeInput && typeof this.settings.onTimePartsChange === 'function') {
            this.settings.onTimePartsChange(this.getTimeParts());
        }
    }

    updateSliderValue(type) {
        const slider = this[`${type}Slider`];
        const valueEl = this.sliderValueElements && this.sliderValueElements[type];
        if (!slider || !valueEl) return;

        const value = Number(slider.value);
        valueEl.textContent = type === 'nanoseconds'
            ? String(value).padStart(9, '0')
            : String(value).padStart(2, '0');
    }

    updateAllSliderValues() {
        ['hours', 'minutes', 'seconds', 'nanoseconds'].forEach((type) => this.updateSliderValue(type));
    }

    getSelectedDate() {
        return this.settings.timeOnly ? null : new Date(this.selectedDate);
    }

    getFractionalSeconds() {
        return this.fractionalSeconds;
    }

    getTimezoneOffset() {
        return this.selectedTimezoneOffset;
    }

    getZonedDate() {
        if (this.selectedTimezoneOffset === null) return null;
        const date = this.selectedDate;
        const prefix = this.isUtcMode() ? 'getUTC' : 'get';
        const field = name => date[`${prefix}${name}`]();
        const result = new Date(0);
        result.setUTCFullYear(field('FullYear'), field('Month'), field('Date'));
        result.setUTCHours(field('Hours'), field('Minutes'), field('Seconds'), date.getMilliseconds());
        result.setTime(result.getTime() - this.selectedTimezoneOffset * 60000);
        return result;
    }

    setTimezoneOffset(offset) {
        if (this.selectedTimezoneOffset === null || !this.timezoneOffsets.includes(offset)) return false;
        const changed = offset !== this.selectedTimezoneOffset;
        this.selectedTimezoneOffset = offset;
        if (this.timezoneSelect) this.timezoneSelect.value = String(offset);
        if (changed && typeof this.settings.onTimezoneChange === 'function') this.settings.onTimezoneChange(offset);
        return true;
    }

    setDate(date, fractionalSeconds) {
        if (this.settings.timeOnly) return false;
        const parsed = this.parseDateLike(date);
        if (!parsed) return false;
        if (fractionalSeconds !== undefined &&
            (typeof fractionalSeconds !== 'string' || !/^\d{9}$/.test(fractionalSeconds) ||
             Number(fractionalSeconds.slice(0, 3)) !== parsed.getMilliseconds())) return false;

        this.selectedDate = new Date(parsed);
        this.setFractionalSecondsFromValue(date, parsed);
        if (fractionalSeconds !== undefined) this.fractionalSeconds = fractionalSeconds;
        if (this.settings.dateOnly) {
            this.clearTime(this.selectedDate);
            this.fractionalSeconds = '000000000';
        }
        this.syncSlidersFromDate();
        this.populateYearDropdown();

        this.syncDropdownsToSelected();
        this.renderCalendar();
        this.updateSelectedDatetime();
        return true;
    }

    destroy() {
        this.stopPortalTracking();
        if (this.portalAttachmentObserver) {
            this.portalAttachmentObserver.disconnect();
            this.portalAttachmentObserver = null;
        }
        if (this.portalDialog && this.boundPortalDialogHidden) {
            this.portalDialog.removeEventListener('hidden.bs.modal', this.boundPortalDialogHidden);
        }
        if (this.boundHandleDocumentClick) {
            document.removeEventListener('click', this.boundHandleDocumentClick, true);
        }
        if (this.triggerElement && this.boundHandleTriggerClick) {
            this.triggerElement.removeEventListener('click', this.boundHandleTriggerClick);
        }
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
        if (this.triggerElement && this.triggerElement.dataset) {
            this.triggerElement.dataset.datepickerInitialized = '';
        }
        if (this.portalRoot && typeof window !== 'undefined' && window.DateTimePickers && this.triggerElement &&
            window.DateTimePickers[this.triggerElement.id] === this) {
            delete window.DateTimePickers[this.triggerElement.id];
        }
    }
}

(function registerDateTimePickerHelpers() {
    if (typeof window === 'undefined') return;

    window.DateTimePickers = window.DateTimePickers || {};

    window.initDateTimePickers = function initDateTimePickers(customOptions) {
        const options = DateTimePicker.normalizeOptions(customOptions || {});
        const elements = document.querySelectorAll('.datepick');

        elements.forEach((element) => {
            if (element.dataset.datepickerInitialized) return;

            const elementId = element.id;
            if (!elementId) {
                console.warn('DateTimePicker: Element with class "datepick" has no ID, skipping:', element);
                return;
            }

            const pickerOptions = { ...options };
            const initialValue = element.value || element.dataset.initialValue;
            if (initialValue) {
                pickerOptions.initialValue = initialValue;
            }

            const dispatchInput = () => {
                if (window.DateTimePickers[elementId]) {
                    element.dispatchEvent(new Event('input', { bubbles: true }));
                }
            };
            if (typeof pickerOptions.onSelect !== 'function') pickerOptions.onSelect = dispatchInput;
            if (typeof pickerOptions.onChange !== 'function') pickerOptions.onChange = dispatchInput;
            if (pickerOptions.timeOnly && typeof pickerOptions.onTimePartsChange !== 'function') pickerOptions.onTimePartsChange = dispatchInput;

            window.DateTimePickers[elementId] = new DateTimePicker(element, pickerOptions);
            element.dataset.datepickerInitialized = 'true';
        });
    };

    window.getDateTimePicker = function getDateTimePicker(id) {
        return window.DateTimePickers[id] || null;
    };

    window.copyDateTime = function copyDateTime(fromId, toId, callback) {
        const fromPicker = window.getDateTimePicker(fromId);
        const toPicker = window.getDateTimePicker(toId);
        if (!fromPicker || !toPicker) {
            return false;
        }

        const fromParts = fromPicker.getTimeParts();
        if (fromPicker.settings.timeOnly !== toPicker.settings.timeOnly) return false;
        if (fromParts ? !toPicker.setTimeParts(fromParts) : !toPicker.setDate(fromPicker.getSelectedDate(), fromPicker.getFractionalSeconds())) return false;
        const toElement = document.getElementById(toId);
        if (toElement) {
            toElement.dispatchEvent(new Event('input', { bubbles: true }));
        }

        if (typeof callback === 'function') callback();
        return true;
    };

    window.destroyDateTimePicker = function destroyDateTimePicker(id) {
        const picker = window.DateTimePickers[id];
        if (!picker) return;
        picker.destroy();
        delete window.DateTimePickers[id];
    };

    window.reinitDateTimePicker = function reinitDateTimePicker(id, options) {
        window.destroyDateTimePicker(id);
        const element = document.getElementById(id);
        if (!element) return;
        element.classList.add('datepick');
        window.initDateTimePickers(options || {});
    };

    // Explicit init only. Call window.initDateTimePickers(options) when you want
    // automatic wiring for .datepick elements in a specific context.
})();

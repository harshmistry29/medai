const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_SELF_REGISTER_ROLES = new Set(['patient', 'doctor']);

const isValidObjectId = (value) => {
    return typeof value === 'string'
        ? mongoose.Types.ObjectId.isValid(value) && String(new mongoose.Types.ObjectId(value)) === value
        : mongoose.Types.ObjectId.isValid(value);
};

const isValidEmail = (email) => EMAIL_REGEX.test(String(email || '').trim().toLowerCase());

const isValidDateKey = (value) => {
    const str = String(value || '').trim();
    if (!DATE_KEY_REGEX.test(str)) return false;
    const parsed = new Date(`${str}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === str;
};

const getUtcDateKey = (date = new Date()) => new Date(date).toISOString().slice(0, 10);

const parseDateDayRange = (rawDate) => {
    const str = String(rawDate || '').slice(0, 10);
    if (!isValidDateKey(str)) return null;
    const start = new Date(`${str}T00:00:00.000Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { isoDate: str, start, end };
};

const toFiniteNumberInRange = (value, { min = -Infinity, max = Infinity, allowUndefined = true } = {}) => {
    if (value === undefined || value === null || value === '') {
        return allowUndefined ? { ok: true, value: undefined } : { ok: false, value: undefined };
    }
    const num = Number(value);
    if (!Number.isFinite(num) || num < min || num > max) {
        return { ok: false, value: undefined };
    }
    return { ok: true, value: num };
};

const isSafeHttpUrl = (value) => {
    const str = String(value || '').trim();
    if (!str) return false;
    try {
        const parsed = new URL(str);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

const sanitizeString = (value, maxLength = 200) => {
    return String(value ?? '').trim().slice(0, maxLength);
};

module.exports = {
    ALLOWED_SELF_REGISTER_ROLES,
    isValidObjectId,
    isValidEmail,
    isValidDateKey,
    getUtcDateKey,
    parseDateDayRange,
    toFiniteNumberInRange,
    isSafeHttpUrl,
    sanitizeString
};

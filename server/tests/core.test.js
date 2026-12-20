const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const {
    ALLOWED_SELF_REGISTER_ROLES,
    isValidObjectId,
    isValidEmail,
    isValidDateKey,
    parseDateDayRange,
    toFiniteNumberInRange,
    isSafeHttpUrl
} = require('../utils/validators');
const { TTLCache } = require('../utils/cache');
const { createRateLimiter } = require('../middleware/rateLimit');
const { detectEmergencySymptoms, detectEmergencyText, _internal: mlInternal } = require('../utils/aiPredictor');
const { _internal: geminiInternal } = require('../utils/gemini');
const oauth = require('../utils/oauth');
const appointmentsRouter = require('../routes/appointments');
const healthRouter = require('../routes/health');

test('validators: blocks admin self-registration role', () => {
    assert.equal(ALLOWED_SELF_REGISTER_ROLES.has('patient'), true);
    assert.equal(ALLOWED_SELF_REGISTER_ROLES.has('doctor'), true);
    assert.equal(ALLOWED_SELF_REGISTER_ROLES.has('admin'), false);
});

test('validators: ObjectId, email, dateKey, URL, numeric range', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidObjectId('not-an-id'), false);
    assert.equal(isValidObjectId('123456789012'), false);

    assert.equal(isValidEmail('alice@example.com'), true);
    assert.equal(isValidEmail('bad-email'), false);

    assert.equal(isValidDateKey('2026-12-20'), true);
    assert.equal(isValidDateKey('2026-02-31'), false);
    assert.equal(isValidDateKey('20-12-2026'), false);
    assert.ok(parseDateDayRange('2026-12-20'));
    assert.equal(parseDateDayRange('invalid'), null);

    assert.equal(isSafeHttpUrl('https://example.com/doc.pdf'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('dummy-url'), false);

    assert.deepEqual(toFiniteNumberInRange('500', { min: 0, max: 1000 }), { ok: true, value: 500 });
    assert.equal(toFiniteNumberInRange('-5', { min: 0, max: 1000 }).ok, false);
    assert.equal(toFiniteNumberInRange('abc', { min: 0, max: 1000 }).ok, false);
});

test('appointments: status transitions enforce lifecycle rules', () => {
    const { canTransitionStatus } = appointmentsRouter._internal;
    assert.equal(canTransitionStatus('pending', 'scheduled'), true);
    assert.equal(canTransitionStatus('pending', 'cancelled'), true);
    assert.equal(canTransitionStatus('scheduled', 'completed'), true);
    assert.equal(canTransitionStatus('cancelled', 'scheduled'), false);
    assert.equal(canTransitionStatus('completed', 'cancelled'), false);
    assert.equal(canTransitionStatus('pending', 'completed'), false);
});

test('health: rejects empty or out-of-range metric payloads', () => {
    const { parseMetricEntry } = healthRouter._internal;
    assert.ok(parseMetricEntry({}).error);
    assert.ok(parseMetricEntry({ oxygenLevel: 150 }).error);
    assert.ok(parseMetricEntry({ bloodPressure: { systolic: 500 } }).error);

    const valid = parseMetricEntry({ bloodPressure: { systolic: 120, diastolic: 80 }, heartRate: 72 });
    assert.equal(valid.error, undefined);
    assert.equal(valid.entry.bloodPressure.systolic, 120);
    assert.equal(valid.entry.heartRate, 72);
});

test('TTLCache: deduplicates concurrent work and respects invalidation', async () => {
    const cache = new TTLCache({ maxSize: 2, defaultTtlMs: 5000 });
    let calls = 0;
    const factory = async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return 'ok';
    };

    const [a, b] = await Promise.all([
        cache.getOrCompute('k1', factory),
        cache.getOrCompute('k1', factory)
    ]);
    assert.equal(calls, 1);
    assert.equal(a.value, 'ok');
    assert.equal(b.value, 'ok');

    cache.invalidatePrefix('k');
    assert.equal(cache.get('k1'), undefined);
});

test('rateLimit: blocks requests exceeding limit with 429', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: 'limited' });
    const makeRes = () => {
        const res = {
            headers: {},
            statusCode: 200,
            body: null,
            setHeader(k, v) { this.headers[k] = v; },
            status(code) { this.statusCode = code; return this; },
            json(payload) { this.body = payload; return this; }
        };
        return res;
    };

    let nextCount = 0;
    const req = { ip: '127.0.0.1', baseUrl: '/api/auth' };
    limiter(req, makeRes(), () => { nextCount += 1; });
    limiter(req, makeRes(), () => { nextCount += 1; });
    const res3 = makeRes();
    limiter(req, res3, () => { nextCount += 1; });

    assert.equal(nextCount, 2);
    assert.equal(res3.statusCode, 429);
    assert.equal(res3.body.message, 'limited');
});

test('emergency detector: flags severe symptom combinations and text', () => {
    assert.equal(detectEmergencySymptoms(['chest_pain', 'breathlessness']).isEmergency, true);
    assert.equal(detectEmergencySymptoms(['slurred_speech', 'weakness_of_one_body_side']).isEmergency, true);
    assert.equal(detectEmergencySymptoms(['itching', 'skin_rash']).isEmergency, false);

    assert.equal(detectEmergencyText('I have chest pain and shortness of breath').isEmergency, true);
    assert.equal(detectEmergencyText('What are healthy breakfast ideas?').isEmergency, false);
});

test('gemini helpers: preserves inner code fences while unwrapping outer fence', () => {
    const wrapped = '```markdown\nHello **world**\n```';
    assert.equal(geminiInternal.cleanModelText(wrapped), 'Hello **world**');

    const withInner = 'Here is an example:\n```js\nconst x = 1;\n```\nDone.';
    assert.equal(geminiInternal.cleanModelText(withInner), withInner);
});

test('gemini helpers: formatGeminiContents starts with user and merges same-role turns', () => {
    const contents = geminiInternal.formatGeminiContents(
        [
            { role: 'bot', text: 'Welcome!' },
            { role: 'user', text: 'Hi' },
            { role: 'user', text: 'Also headache' },
            { role: 'bot', text: 'Tell me more' }
        ],
        'Started today'
    );
    assert.equal(contents[0].role, 'user');
    assert.equal(contents[0].parts[0].text, 'Hi\n\nAlso headache');
    assert.equal(contents[1].role, 'model');
    assert.equal(contents[2].role, 'user');
    assert.equal(contents[2].parts[0].text, 'Started today');
});

test('gemini helpers: classifyGeminiError distinguishes missing_key, invalid_key, quota, and avoids digit false positives', () => {
    assert.equal(geminiInternal.classifyGeminiError(new Error('No Gemini API keys are configured in server/.env')), 'missing_key');
    assert.equal(geminiInternal.classifyGeminiError(new Error('[403] PERMISSION_DENIED API_KEY_INVALID')), 'invalid_key');
    assert.equal(geminiInternal.classifyGeminiError(new Error('[429] RESOURCE_EXHAUSTED quota')), 'quota');
    assert.equal(geminiInternal.classifyGeminiError(new Error('Request id 14032 failed unexpectedly')), 'fatal');
});

test('oauth helpers: detects configured providers and builds valid auth URLs', () => {
    const prev = {
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
        FACEBOOK_APP_ID: process.env.FACEBOOK_APP_ID,
        FACEBOOK_APP_SECRET: process.env.FACEBOOK_APP_SECRET,
        CLIENT_URL: process.env.CLIENT_URL
    };

    try {
        delete process.env.GOOGLE_CLIENT_ID;
        delete process.env.GOOGLE_CLIENT_SECRET;
        delete process.env.FACEBOOK_APP_ID;
        delete process.env.FACEBOOK_APP_SECRET;
        assert.deepEqual(oauth.getConfiguredProviders(), { google: false, facebook: false });

        process.env.GOOGLE_CLIENT_ID = 'test-google-id';
        process.env.GOOGLE_CLIENT_SECRET = 'test-google-secret';
        process.env.FACEBOOK_APP_ID = 'test-fb-id';
        process.env.FACEBOOK_APP_SECRET = 'test-fb-secret';
        process.env.CLIENT_URL = 'https://medai.example.com/, https://localhost:5173';

        assert.deepEqual(oauth.getConfiguredProviders(), { google: true, facebook: true });
        assert.equal(oauth.getPrimaryClientOrigin(), 'https://medai.example.com');

        const gUrl = new URL(oauth.buildGoogleAuthUrl({ state: 'abc123', redirectUri: 'https://api.example.com/cb' }));
        assert.equal(gUrl.hostname, 'accounts.google.com');
        assert.equal(gUrl.searchParams.get('state'), 'abc123');
        assert.equal(gUrl.searchParams.get('client_id'), 'test-google-id');

        const fUrl = new URL(oauth.buildFacebookAuthUrl({ state: 'xyz789', redirectUri: 'https://api.example.com/cb' }));
        assert.equal(fUrl.hostname, 'www.facebook.com');
        assert.equal(fUrl.searchParams.get('state'), 'xyz789');
        assert.equal(fUrl.searchParams.get('client_id'), 'test-fb-id');
    } finally {
        for (const [k, v] of Object.entries(prev)) {
            if (v === undefined) delete process.env[k];
            else process.env[k] = v;
        }
    }
});

test('aiPredictor enrichPrediction: uses real score & returns topPredictions', () => {
    const enriched = mlInternal.enrichPrediction({
        disease: 'Fungal infection',
        confidence: 42.5,
        top_predictions: [
            { disease: 'Fungal infection', confidence: 42.5 },
            { disease: 'Allergy', confidence: 18.2 },
            { disease: 'Drug Reaction', confidence: 9.1 }
        ],
        matched_symptoms: ['itching', 'skin_rash'],
        unmatched_symptoms: []
    });

    assert.equal(enriched.confidence, 42.5);
    assert.notEqual(enriched.confidence, 98);
    assert.equal(enriched.topPredictions.length, 3);
    assert.equal(enriched.matchedSymptoms.length, 2);
});

test('predict_bridge.py: normalizes typo keys, returns top-3, rejects unknown-only input', () => {
    const script = path.join(__dirname, '..', 'utils', 'predict_bridge.py');
    const parseOutput = (raw) => {
        const match = raw.match(/BRIDGE_START([\s\S]*)BRIDGE_END/);
        assert.ok(match, `Expected BRIDGE markers in output: ${raw}`);
        return JSON.parse(match[1]);
    };

    const validRaw = execFileSync('python', [script, 'itching,skin_rash,spotting_urination'], { encoding: 'utf8' });
    const valid = parseOutput(validRaw);
    assert.equal(valid.success, true);
    assert.ok(valid.disease);
    assert.ok(Array.isArray(valid.top_predictions) && valid.top_predictions.length === 3);
    assert.ok(valid.matched_symptoms.includes('spotting_ urination'));
    assert.ok(valid.confidence > 0 && valid.confidence <= 100);

    const invalidRaw = execFileSync('python', [script, 'totally_fake_symptom'], { encoding: 'utf8' });
    const invalid = parseOutput(invalidRaw);
    assert.equal(invalid.success, false);
    assert.deepEqual(invalid.unmatched_symptoms, ['totally_fake_symptom']);
});

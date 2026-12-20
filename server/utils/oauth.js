/**
 * Zero-dependency OAuth 2.0 Authorization Code helpers for Google and Facebook.
 * All token exchanges and profile lookups occur strictly server-side.
 */

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

const FACEBOOK_AUTH_URL = 'https://www.facebook.com/v20.0/dialog/oauth';
const FACEBOOK_TOKEN_URL = 'https://graph.facebook.com/v20.0/oauth/access_token';
const FACEBOOK_ME_URL = 'https://graph.facebook.com/v20.0/me';

const getConfiguredProviders = () => ({
    google: Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()),
    facebook: Boolean(process.env.FACEBOOK_APP_ID?.trim() && process.env.FACEBOOK_APP_SECRET?.trim())
});

const getPrimaryClientOrigin = () => {
    const raw = process.env.CLIENT_URL || 'http://localhost:5173';
    const first = String(raw).split(',')[0].trim().replace(/\/$/, '');
    return first || 'http://localhost:5173';
};

const getCallbackBaseUrl = (req) => {
    if (process.env.OAUTH_CALLBACK_BASE_URL) {
        return process.env.OAUTH_CALLBACK_BASE_URL.trim().replace(/\/$/, '');
    }
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:5000').split(',')[0].trim();
    return `${proto}://${host}`;
};

const buildGoogleAuthUrl = ({ state, redirectUri }) => {
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        prompt: 'select_account',
        access_type: 'online'
    });
    return `${GOOGLE_AUTH_URL}?${params.toString()}`;
};

const buildFacebookAuthUrl = ({ state, redirectUri }) => {
    const params = new URLSearchParams({
        client_id: process.env.FACEBOOK_APP_ID.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email,public_profile',
        state
    });
    return `${FACEBOOK_AUTH_URL}?${params.toString()}`;
};

const fetchJsonOrThrow = async (url, options = {}, label = 'OAuth request') => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const detail = data?.error_description || data?.error?.message || data?.error || `HTTP ${res.status}`;
            throw new Error(`${label} failed: ${detail}`);
        }
        return data;
    } finally {
        clearTimeout(timer);
    }
};

const exchangeGoogleCode = async ({ code, redirectUri }) => {
    const tokenData = await fetchJsonOrThrow(
        GOOGLE_TOKEN_URL,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID.trim(),
                client_secret: process.env.GOOGLE_CLIENT_SECRET.trim(),
                redirect_uri: redirectUri,
                grant_type: 'authorization_code'
            }).toString()
        },
        'Google token exchange'
    );

    if (!tokenData.access_token) {
        throw new Error('Google did not return an access token.');
    }

    const profile = await fetchJsonOrThrow(
        GOOGLE_USERINFO_URL,
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
        'Google profile lookup'
    );

    if (!profile?.sub || !profile?.email) {
        throw new Error('Google profile did not include a valid email address.');
    }

    return {
        provider: 'google',
        providerId: String(profile.sub),
        email: String(profile.email).trim().toLowerCase(),
        emailVerified: Boolean(profile.email_verified),
        name: String(profile.name || profile.given_name || profile.email.split('@')[0]).trim().slice(0, 100),
        avatar: typeof profile.picture === 'string' ? profile.picture : ''
    };
};

const exchangeFacebookCode = async ({ code, redirectUri }) => {
    const tokenParams = new URLSearchParams({
        client_id: process.env.FACEBOOK_APP_ID.trim(),
        client_secret: process.env.FACEBOOK_APP_SECRET.trim(),
        redirect_uri: redirectUri,
        code
    });

    const tokenData = await fetchJsonOrThrow(
        `${FACEBOOK_TOKEN_URL}?${tokenParams.toString()}`,
        { method: 'GET' },
        'Facebook token exchange'
    );

    if (!tokenData.access_token) {
        throw new Error('Facebook did not return an access token.');
    }

    const meParams = new URLSearchParams({
        fields: 'id,name,email,picture.type(large)',
        access_token: tokenData.access_token
    });

    const profile = await fetchJsonOrThrow(
        `${FACEBOOK_ME_URL}?${meParams.toString()}`,
        { method: 'GET' },
        'Facebook profile lookup'
    );

    if (!profile?.id) {
        throw new Error('Facebook profile lookup did not return a user ID.');
    }
    if (!profile?.email) {
        throw new Error('Your Facebook account did not share an email address. Please grant email permission or sign up with email.');
    }

    return {
        provider: 'facebook',
        providerId: String(profile.id),
        email: String(profile.email).trim().toLowerCase(),
        emailVerified: true,
        name: String(profile.name || profile.email.split('@')[0]).trim().slice(0, 100),
        avatar: profile.picture?.data?.url || ''
    };
};

module.exports = {
    getConfiguredProviders,
    getPrimaryClientOrigin,
    getCallbackBaseUrl,
    buildGoogleAuthUrl,
    buildFacebookAuthUrl,
    exchangeGoogleCode,
    exchangeFacebookCode
};

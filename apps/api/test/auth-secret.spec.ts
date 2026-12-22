import { describe, it } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { AUTH_SECRET_MIN_LENGTH, getAuthSecret } from '../dist/config/auth-secret.js';
import authConfig from '../dist/config/auth.config.js';

const loadAuthModule = (secret?: string) => {
  const env = { ...process.env };
  delete env.BETTER_AUTH_SECRET;
  if (secret !== undefined) env.BETTER_AUTH_SECRET = secret;
  const authModule = fileURLToPath(new URL('../dist/lib/auth.js', import.meta.url));
  return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(authModule)})`], {
    env,
    encoding: 'utf8',
  });
};

describe('BETTER_AUTH_SECRET validation', () => {
  it('throws a clear error when missing, empty or blank', () => {
    for (const env of [{}, { BETTER_AUTH_SECRET: '' }, { BETTER_AUTH_SECRET: ' '.repeat(40) }]) {
      assert.throws(() => getAuthSecret(env), /BETTER_AUTH_SECRET is required/);
    }
  });

  it('throws when shorter than 32 characters, without revealing the value', () => {
    const secret = 'x'.repeat(AUTH_SECRET_MIN_LENGTH - 1);
    assert.throws(
      () => getAuthSecret({ BETTER_AUTH_SECRET: secret }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /at least 32 characters long \(received 31\)/);
        assert.ok(!err.message.includes(secret));
        return true;
      },
    );
  });

  it('accepts a secret of exactly 32 characters', () => {
    const secret = 'x'.repeat(32);
    assert.strictEqual(getAuthSecret({ BETTER_AUTH_SECRET: secret }), secret);
  });

  it('rejects the .env.example placeholder and obvious placeholder secrets', () => {
    for (const placeholder of [
      'brewquest_super_secret_key_change_me_in_production',
      'replace-with-a-real-32-char-secret-value',
      'dev-change-me-to-something-much-longer-123',
      'example-secret-value-that-is-over-32-chars',
    ]) {
      assert.throws(
        () => getAuthSecret({ BETTER_AUTH_SECRET: placeholder }),
        /must not be a placeholder value/,
      );
    }
  });

  it('auth.config fails fast instead of using a fallback', () => {
    const original = process.env.BETTER_AUTH_SECRET;
    const factory = ((authConfig as { default?: unknown }).default ?? authConfig) as () => {
      secret: string;
    };
    try {
      assert.strictEqual(factory().secret, original);
      delete process.env.BETTER_AUTH_SECRET;
      assert.throws(() => factory(), /BETTER_AUTH_SECRET is required/);
    } finally {
      process.env.BETTER_AUTH_SECRET = original;
    }
  });

  it('lib/auth refuses to load with a missing or short secret, and loads with a valid one', () => {
    const missing = loadAuthModule();
    assert.notStrictEqual(missing.status, 0);
    assert.match(missing.stderr, /BETTER_AUTH_SECRET is required/);

    const short = loadAuthModule('too-short');
    assert.notStrictEqual(short.status, 0);
    assert.match(short.stderr, /at least 32 characters long/);

    const valid = loadAuthModule('v'.repeat(32));
    assert.strictEqual(valid.status, 0, valid.stderr);
  });
});

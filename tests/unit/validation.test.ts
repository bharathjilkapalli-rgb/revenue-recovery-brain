import { describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { parseBody, readEnvironment, requestOrigin } from '@/lib/api/validation';

function req(url: string): NextRequest {
  return new NextRequest(url);
}

describe('readEnvironment', () => {
  it('defaults to TEST', () => {
    expect(readEnvironment(req('http://localhost/api/bootstrap'))).toBe('TEST');
  });

  it('honours ?env=LIVE', () => {
    expect(readEnvironment(req('http://localhost/api/bootstrap?env=LIVE'))).toBe('LIVE');
  });

  it('is case-insensitive', () => {
    expect(readEnvironment(req('http://localhost/api/bootstrap?env=live'))).toBe('LIVE');
  });

  it('falls back to TEST for unknown values instead of throwing', () => {
    expect(readEnvironment(req('http://localhost/api/bootstrap?env=PRODUCTION'))).toBe('TEST');
    expect(readEnvironment(req('http://localhost/api/bootstrap?env='))).toBe('TEST');
  });

  it('honours an explicit fallback', () => {
    expect(readEnvironment(req('http://localhost/api/x'), 'LIVE')).toBe('LIVE');
  });
});

describe('parseBody', () => {
  const schema = z.object({ name: z.string().min(1), count: z.number().int().positive() });

  function post(body: string): NextRequest {
    return new NextRequest('http://localhost/api/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
  }

  it('returns parsed data for a valid body', async () => {
    const result = await parseBody(post(JSON.stringify({ name: 'ok', count: 3 })), schema);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toEqual({ name: 'ok', count: 3 });
  });

  it('returns 400 with field errors for a schema violation', async () => {
    const result = await parseBody(post(JSON.stringify({ name: '', count: -1 })), schema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      const body = await result.response.json();
      expect(body.error).toBe('Validation failed.');
      expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(['name', 'count']));
    }
  });

  it('returns 400 for malformed JSON', async () => {
    const result = await parseBody(post('{not json'), schema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      expect((await result.response.json()).error).toMatch(/JSON/);
    }
  });
});

describe('requestOrigin', () => {
  it('falls back to the parsed URL when no headers are present', () => {
    expect(requestOrigin(req('http://localhost/api/x'))).toBe('http://localhost');
  });

  it('prefers x-forwarded-host + x-forwarded-proto (behind a proxy)', () => {
    const request = new NextRequest('http://internal:3000/api/x', {
      headers: {
        'x-forwarded-host': 'recoverybrain.up.railway.app',
        'x-forwarded-proto': 'https',
        host: 'internal:3000',
      },
    });
    expect(requestOrigin(request)).toBe('https://recoverybrain.up.railway.app');
  });

  it('uses the Host header when nothing is forwarded', () => {
    const request = new NextRequest('http://localhost:3002/api/x', {
      headers: { host: 'localhost:3002' },
    });
    expect(requestOrigin(request)).toBe('http://localhost:3002');
  });
});

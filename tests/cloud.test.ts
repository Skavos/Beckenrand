import { describe, expect, it } from 'vitest';
import { cloudSign, cloudText, readNote, when } from '../src/core/cloud.ts';

const now = new Date(2026, 11, 23, 20, 5), at = new Date(2026, 11, 23, 14, 7).getTime();
const note = (x: object): string => JSON.stringify({ v: 1, on: true, apps: { beckenrand: { at } }, tries: {}, ...x });

describe('the note Klarheit leaves', () => {
  it('is read, and anything else means not connected', () => {
    expect(readNote(note({}))).toEqual({ on: true, at });
    expect(readNote(note({ apps: { looping: { at } } }))).toEqual({ on: true });
    for (const bad of [null, '', '{', 'null', '[]', '{"v":2,"on":true}', '{"v":1,"on":"ja"}']) expect(readNote(bad).on).toBe(false);
    expect(readNote(note({ tries: { beckenrand: { message: 'Kein Platz mehr.' } } }))).toEqual({ on: true, at, trouble: 'Kein Platz mehr.' });
  });
  it('says when', () => {
    expect(when(at, now)).toBe('heute um 14:07'); expect(when(at - 864e5, now)).toBe('gestern um 14:07');
    expect(when(new Date(2026, 11, 3, 9).getTime(), now)).toBe('am 3. Dezember'); expect(when(new Date(2025, 0, 3).getTime(), now)).toBe('am 3. Januar 2025');
  });
  it('never claims to be saved when it is not', () => {
    expect(cloudText({ on: false }, now)).toMatch(/^Liegt nur auf diesem Gerät\. Verbinde Klarheit/);
    expect(cloudText({ on: true }, now)).toMatch(/^Liegt nur auf diesem Gerät\. Nach dem ersten Duell/);
    expect(cloudText({ on: true, at }, now)).toBe('In Nextcloud gesichert: heute um 14:07. Das geht von selbst.');
    expect(cloudText({ on: true, at, trouble: 'Kein Platz mehr.' }, now)).toBe('In Nextcloud gesichert: heute um 14:07. Kein Platz mehr.');
    expect(cloudText({ on: false, at }, now)).toMatch(/nicht mehr mit Nextcloud verbunden/);
  });
  it('the sign tells saving, saved and not saved apart', () => {
    const s = { on: true, at, saving: false, online: true };
    expect(cloudSign({ ...s, on: false }, now)).toBeNull(); expect(cloudSign({ on: true, saving: false, online: true }, now)).toBeNull();
    expect(cloudSign(s, now)?.shape).toBe('ok'); expect(cloudSign({ ...s, saving: true }, now)?.shape).toBe('sync');
    expect(cloudSign({ ...s, online: false }, now)?.shape).toBe('off'); expect(cloudSign({ ...s, trouble: 'x' }, now)?.shape).toBe('off');
  });
});

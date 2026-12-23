import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BrewMethod } from '@brewquest/db';
import { AuthGuard } from '../dist/common/guards/auth.guard.js';
import { BrewLogsController } from '../dist/modules/brew-logs/controllers/brew-logs.controller.js';
import { BrewLogsQueryDto } from '../dist/modules/brew-logs/dto/brew-logs-query.dto.js';
import { CreateBrewLogDto } from '../dist/modules/brew-logs/dto/create-brew-log.dto.js';
import { UpdateBrewLogDto } from '../dist/modules/brew-logs/dto/update-brew-log.dto.js';
import { PassportController } from '../dist/modules/passport/controllers/passport.controller.js';

const invalidFields = async (dto: new () => object, plain: object) =>
  (await validate(plainToInstance(dto, plain))).map(({ property }) => property);

const instant = { coffeeId: 'c-1', brewMethod: 'INSTANT', rating: 4 };
const fromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

describe('brew log and passport routes', () => {
  for (const controller of [BrewLogsController, PassportController]) {
    it(`${controller.name} requires a session on every route`, () => {
      assert.deepStrictEqual(Reflect.getMetadata(GUARDS_METADATA, controller), [AuthGuard]);
    });
  }
});

describe('CreateBrewLogDto', () => {
  it('needs only a coffee, a method and a rating', async () => {
    assert.deepStrictEqual(await invalidFields(CreateBrewLogDto, instant), []);
    assert.deepStrictEqual(await invalidFields(CreateBrewLogDto, {}), [
      'coffeeId',
      'brewMethod',
      'rating',
    ]);
  });

  it('accepts a full recipe and every brew method', async () => {
    for (const brewMethod of Object.values(BrewMethod)) {
      const recipe = {
        ...instant,
        brewMethod,
        brewedAt: fromNow(-60),
        tastingNotes: 'Cocoa',
        coffeeDoseGrams: 18.5,
        waterAmountMl: 250,
        waterTempCelsius: 93,
        brewTimeSeconds: 210,
        grindSize: 'medium-fine',
      };
      assert.deepStrictEqual(await invalidFields(CreateBrewLogDto, recipe), []);
    }
  });

  it('rejects values outside their range or type', async () => {
    for (const [field, values] of Object.entries({
      rating: [0, 6, 3.5, '4', null],
      brewMethod: ['instant', 'TEA', null],
      coffeeId: ['', 7, null],
      tastingNotes: ['x'.repeat(2001), 5],
      coffeeDoseGrams: [0, -1, 1001, '18'],
      waterAmountMl: [0, 2.5, 10_001],
      waterTempCelsius: [-1, 101],
      brewTimeSeconds: [0, 172_801],
      grindSize: ['x'.repeat(51)],
    })) {
      for (const value of values) {
        const invalid = await invalidFields(CreateBrewLogDto, { ...instant, [field]: value });
        assert.deepStrictEqual(invalid, [field], `${field}=${String(value).slice(0, 20)}`);
      }
    }
  });

  it('allows brewedAt up to five minutes ahead and rejects later or malformed times', async () => {
    const check = (brewedAt: unknown) => invalidFields(CreateBrewLogDto, { ...instant, brewedAt });
    for (const valid of [fromNow(0), fromNow(4), fromNow(-60), '2026-01-05T08:30:00+05:30']) {
      assert.deepStrictEqual(await check(valid), [], valid);
    }
    for (const invalid of [
      fromNow(6),
      fromNow(60 * 24),
      '2026-02-30T08:00:00Z',
      '2026-01-05',
      '2026-01-05T08:30:00', // no offset, so the moment is ambiguous
      'yesterday',
      1_700_000_000,
      null,
    ]) {
      assert.deepStrictEqual(await check(invalid), ['brewedAt'], String(invalid));
    }
  });
});

describe('UpdateBrewLogDto', () => {
  it('accepts any subset and null for optional details, but not for required fields', async () => {
    const cleared = { tastingNotes: null, coffeeDoseGrams: null, grindSize: null };
    for (const plain of [{}, { rating: 5 }, cleared]) {
      assert.deepStrictEqual(await invalidFields(UpdateBrewLogDto, plain), []);
    }
    for (const field of ['coffeeId', 'brewMethod', 'rating', 'brewedAt']) {
      assert.deepStrictEqual(await invalidFields(UpdateBrewLogDto, { [field]: null }), [field]);
    }
  });
});

describe('BrewLogsQueryDto', () => {
  it('defaults to page 1 with 20 logs, caps the limit at 50 and checks the method', async () => {
    const { page, limit } = plainToInstance(BrewLogsQueryDto, {});
    assert.deepStrictEqual({ page, limit }, { page: 1, limit: 20 });
    assert.deepStrictEqual(await invalidFields(BrewLogsQueryDto, { limit: '50' }), []);
    assert.deepStrictEqual(await invalidFields(BrewLogsQueryDto, { limit: '51' }), ['limit']);
    assert.deepStrictEqual(await invalidFields(BrewLogsQueryDto, { brewMethod: 'TEA' }), [
      'brewMethod',
    ]);
  });
});

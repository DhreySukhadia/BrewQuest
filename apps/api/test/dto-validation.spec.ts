import { describe, it } from 'node:test';
import assert from 'node:assert';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateCoffeeDto } from '../dist/modules/coffees/dto/create-coffee.dto.js';
import { UpdateCoffeeDto } from '../dist/modules/coffees/dto/update-coffee.dto.js';
import { ReviewCoffeeDto } from '../dist/modules/coffees/dto/review-coffee.dto.js';
import { CreateRoasterDto } from '../dist/modules/roasters/dto/create-roaster.dto.js';
import { UpdateRoasterDto } from '../dist/modules/roasters/dto/update-roaster.dto.js';
import { CreateAttributeDto } from '../dist/modules/attributes/dto/create-attribute.dto.js';
import { AttributeQueryDto } from '../dist/modules/attributes/dto/attribute-query.dto.js';
import { AssignCoffeeAttributeDto } from '../dist/modules/coffees/dto/assign-coffee-attribute.dto.js';
import { CreateCustomCoffeeDto } from '../dist/modules/coffees/dto/create-custom-coffee.dto.js';
import { UpdateCustomCoffeeDto } from '../dist/modules/coffees/dto/update-custom-coffee.dto.js';
import { SearchCoffeesQueryDto } from '../dist/modules/search/dto/search-coffees-query.dto.js';
import { AttributeCategory } from '@brewquest/db';

describe('DTO Validation', () => {
  describe('CreateCoffeeDto', () => {
    it('should validate valid CreateCoffeeDto successfully', async () => {
      const plain = {
        name: 'Ethiopia Yirgacheffe',
        roasterId: 'roaster-123',
        origin: 'Ethiopia',
        region: 'Gedeo',
        farm: 'Halo Beriti',
        altitude: '2000-2200m',
        variety: 'Kurume, Dega',
        processing: 'Washed',
        roast: 'Light',
      };
      const dto = plainToInstance(CreateCoffeeDto, plain);
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail when name is missing', async () => {
      const plain = { origin: 'Colombia' };
      const dto = plainToInstance(CreateCoffeeDto, plain);
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });

    it('should fail when name is empty string', async () => {
      const plain = { name: '' };
      const dto = plainToInstance(CreateCoffeeDto, plain);
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });
  });

  describe('UpdateCoffeeDto', () => {
    it('should validate empty update payload as valid (all fields optional)', async () => {
      const dto = plainToInstance(UpdateCoffeeDto, {});
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail if name is empty string when provided', async () => {
      const dto = plainToInstance(UpdateCoffeeDto, { name: '' });
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });
  });

  describe('CreateRoasterDto', () => {
    it('should validate valid CreateRoasterDto successfully', async () => {
      const dto = plainToInstance(CreateRoasterDto, { name: 'Square Mile Coffee Roasters' });
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail when name is missing', async () => {
      const dto = plainToInstance(CreateRoasterDto, {});
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });

    it('should fail when name is empty string', async () => {
      const dto = plainToInstance(CreateRoasterDto, { name: '' });
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });
  });

  describe('UpdateRoasterDto', () => {
    it('should validate empty payload as valid', async () => {
      const dto = plainToInstance(UpdateRoasterDto, {});
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should validate valid name update', async () => {
      const dto = plainToInstance(UpdateRoasterDto, { name: 'Updated Roaster Name' });
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });
  });

  describe('CreateAttributeDto', () => {
    it('should validate valid CreateAttributeDto successfully', async () => {
      const plain = {
        name: 'Bergamot',
        category: AttributeCategory.FLAVOR,
        description: 'Delicate citrus aroma',
      };
      const dto = plainToInstance(CreateAttributeDto, plain);
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail when name is missing', async () => {
      const plain = { category: AttributeCategory.FLAVOR };
      const dto = plainToInstance(CreateAttributeDto, plain);
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });

    it('should fail when name is empty string', async () => {
      const plain = { name: '', category: AttributeCategory.FLAVOR };
      const dto = plainToInstance(CreateAttributeDto, plain);
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'name'));
    });

    it('should fail when category is invalid', async () => {
      const plain = { name: 'Valid Name', category: 'INVALID_CATEGORY' };
      const dto = plainToInstance(CreateAttributeDto, plain);
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'category'));
    });
  });

  describe('AttributeQueryDto', () => {
    it('should validate empty query as valid (optional category)', async () => {
      const dto = plainToInstance(AttributeQueryDto, {});
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should validate valid category query', async () => {
      const dto = plainToInstance(AttributeQueryDto, { category: AttributeCategory.BODY });
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail when category query is not a valid enum value', async () => {
      const dto = plainToInstance(AttributeQueryDto, { category: 'UNKNOWN' });
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'category'));
    });
  });

  describe('AssignCoffeeAttributeDto', () => {
    it('should validate valid AssignCoffeeAttributeDto with strength', async () => {
      const dto = plainToInstance(AssignCoffeeAttributeDto, {
        attributeId: 'attr-123',
        strength: 4.5,
      });
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should validate valid AssignCoffeeAttributeDto without strength (nullable strength)', async () => {
      const dto = plainToInstance(AssignCoffeeAttributeDto, {
        attributeId: 'attr-123',
      });
      const errors = await validate(dto);
      assert.strictEqual(errors.length, 0);
    });

    it('should fail when attributeId is missing', async () => {
      const dto = plainToInstance(AssignCoffeeAttributeDto, { strength: 3.0 });
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'attributeId'));
    });

    it('should fail when strength is not a number', async () => {
      const dto = plainToInstance(AssignCoffeeAttributeDto, {
        attributeId: 'attr-123',
        strength: 'not-a-number' as unknown as number,
      });
      const errors = await validate(dto);
      assert.ok(errors.some((e) => e.property === 'strength'));
    });
  });

  describe('ReviewCoffeeDto', () => {
    it('should validate VERIFIED and REJECTED statuses', async () => {
      for (const reviewStatus of ['VERIFIED', 'REJECTED']) {
        const dto = plainToInstance(ReviewCoffeeDto, { reviewStatus });
        const errors = await validate(dto);
        assert.strictEqual(errors.length, 0);
      }
    });

    it('should reject DRAFT, PENDING_REVIEW, and unknown statuses', async () => {
      for (const reviewStatus of ['DRAFT', 'PENDING_REVIEW', 'MERGED', 'INVALID']) {
        const dto = plainToInstance(ReviewCoffeeDto, { reviewStatus });
        const errors = await validate(dto);
        assert.ok(errors.some((e) => e.property === 'reviewStatus'));
      }
    });
  });

  /** Property names that failed validation. */
  const invalid = async (dto: new () => object, plain: object) =>
    (await validate(plainToInstance(dto, plain))).map((e) => e.property);
  const attributeSet = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ attributeId: `a-${i}`, strength: 3 }));

  describe('CreateCustomCoffeeDto', () => {
    const valid = { name: 'Bru Gold', format: 'INSTANT' };

    it('accepts a name and format, with up to 8 attributes', async () => {
      assert.deepStrictEqual(await invalid(CreateCustomCoffeeDto, valid), []);
      assert.deepStrictEqual(
        await invalid(CreateCustomCoffeeDto, { ...valid, attributes: attributeSet(8) }),
        [],
      );
    });

    it('requires a known format', async () => {
      assert.deepStrictEqual(await invalid(CreateCustomCoffeeDto, { name: 'x' }), ['format']);
      for (const format of ['POD', null]) {
        assert.deepStrictEqual(await invalid(CreateCustomCoffeeDto, { ...valid, format }), [
          'format',
        ]);
      }
    });

    it('rejects malformed attribute lists', async () => {
      for (const attributes of [
        null,
        'a-1',
        [null],
        ['a-1'],
        attributeSet(9),
        [{ attributeId: 'a-1' }, { attributeId: 'a-1' }],
        [{ attributeId: '' }],
        [{ attributeId: 'a-1', strength: 0.5 }],
        [{ attributeId: 'a-1', strength: 5.1 }],
      ]) {
        assert.deepStrictEqual(
          await invalid(CreateCustomCoffeeDto, { ...valid, attributes }),
          ['attributes'],
          JSON.stringify(attributes),
        );
      }
    });
  });

  describe('UpdateCustomCoffeeDto', () => {
    it('accepts partial updates, clearing text with null, and an empty attribute list', async () => {
      assert.deepStrictEqual(await invalid(UpdateCustomCoffeeDto, {}), []);
      assert.deepStrictEqual(
        await invalid(UpdateCustomCoffeeDto, { origin: null, attributes: [] }),
        [],
      );
    });

    it('does not allow format or attributes to be null', async () => {
      assert.deepStrictEqual(
        await invalid(UpdateCustomCoffeeDto, { format: null, attributes: null }),
        ['format', 'attributes'],
      );
    });
  });

  describe('ReviewCoffeeDto format and attributes', () => {
    it('accepts both and rejects null or unknown values', async () => {
      const base = { reviewStatus: 'VERIFIED' };
      assert.deepStrictEqual(
        await invalid(ReviewCoffeeDto, { ...base, format: 'GROUND', attributes: attributeSet(2) }),
        [],
      );
      assert.deepStrictEqual(
        await invalid(ReviewCoffeeDto, { ...base, format: null, attributes: attributeSet(9) }),
        ['format', 'attributes'],
      );
    });
  });

  describe('SearchCoffeesQueryDto', () => {
    it('applies paging defaults and converts query strings', () => {
      const empty = plainToInstance(SearchCoffeesQueryDto, {});
      assert.deepStrictEqual([empty.page, empty.limit], [1, 20]);

      const dto = plainToInstance(SearchCoffeesQueryDto, {
        page: '2',
        limit: '5',
        format: 'INSTANT',
        attributeId: ['a', 'b'],
      });
      assert.deepStrictEqual([dto.page, dto.limit], [2, 5]);
      assert.deepStrictEqual(dto.format, ['INSTANT']);
      assert.deepStrictEqual(dto.attributeId, ['a', 'b']);
    });

    it('rejects out-of-range and malformed values', async () => {
      for (const [property, value] of [
        ['page', '0'],
        ['page', '10001'],
        ['page', '1.5'],
        ['limit', '0'],
        ['limit', '51'],
        ['limit', 'abc'],
        ['q', 'x'.repeat(101)],
        ['q', ['a', 'b']],
        ['format', 'POD'],
        ['format', ['INSTANT', 'POD']],
        ['attributeId', { x: 'y' }],
        ['roasterId', ''],
        ['category', 'TASTE'],
        ['sort', 'popular'],
      ] as const) {
        assert.deepStrictEqual(
          await invalid(SearchCoffeesQueryDto, { [property]: value }),
          [property],
          `${property}=${JSON.stringify(value)}`,
        );
      }
    });
  });
});

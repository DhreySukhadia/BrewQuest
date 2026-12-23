import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  AttributeCategory,
  CoffeeFormat,
  CoffeeReviewStatus,
  CoffeeSource,
  PrismaClient,
} from '@prisma/client';
import { refreshCoffeeSearchText } from '../src/search-text.ts';

if (!process.env.DATABASE_URL) {
  const localEnv = resolve(process.cwd(), '.env');
  if (existsSync(localEnv)) {
    process.loadEnvFile(localEnv);
  }
}

const prisma = new PrismaClient();

interface SeedAttribute {
  name: string;
  category: AttributeCategory;
  description: string;
  /** 0-1 position on the category's scale; only BODY, ACIDITY, SWEETNESS and BITTERNESS have one. */
  intensity?: number;
}

interface SeedCoffee {
  id: string;
  name: string;
  format: CoffeeFormat;
  roasterName: string;
  origin: string;
  region: string | null;
  farm: string | null;
  altitude: string | null;
  variety: string | null;
  processing: string;
  roast: string;
  attributes: Array<{ name: string; strength: number }>;
}

const ATTRIBUTES: SeedAttribute[] = [
  // FLAVOR
  { name: 'Chocolate', category: AttributeCategory.FLAVOR, description: 'Rich cocoa and milk chocolate notes' },
  { name: 'Caramel', category: AttributeCategory.FLAVOR, description: 'Warm burnt-sugar caramel sweetness' },
  { name: 'Nutty', category: AttributeCategory.FLAVOR, description: 'Toasted hazelnut, almond, or walnut notes' },
  { name: 'Berry', category: AttributeCategory.FLAVOR, description: 'Juicy blueberry, blackberry, or strawberry notes' },
  { name: 'Citrus', category: AttributeCategory.FLAVOR, description: 'Zesty bergamot, orange, or lemon peel notes' },
  { name: 'Jasmine', category: AttributeCategory.FLAVOR, description: 'Delicate white-blossom floral flavor' },
  { name: 'Spiced', category: AttributeCategory.FLAVOR, description: 'Warm cardamom, cinnamon, or clove undertones' },

  // AROMA
  { name: 'Floral', category: AttributeCategory.AROMA, description: 'Fragrant blossom and jasmine aromatics' },
  { name: 'Roasted Almond', category: AttributeCategory.AROMA, description: 'Warm nutty aroma on bloom and pour' },
  { name: 'Sweet Cocoa', category: AttributeCategory.AROMA, description: 'Comforting hot-chocolate fragrance' },

  // BODY
  { name: 'Smooth', category: AttributeCategory.BODY, intensity: 0.5, description: 'Round, approachable mouthfeel without harsh edges' },
  { name: 'Creamy', category: AttributeCategory.BODY, intensity: 0.7, description: 'Velvety, milk-friendly texture' },
  { name: 'Silky', category: AttributeCategory.BODY, intensity: 0.3, description: 'Tea-like, polished medium-light mouthfeel' },
  { name: 'Full-Bodied', category: AttributeCategory.BODY, intensity: 0.95, description: 'Dense, syrupy weight on the palate' },

  // ACIDITY
  { name: 'Crisp', category: AttributeCategory.ACIDITY, intensity: 0.65, description: 'Refreshing, clean apple-like liveliness' },
  { name: 'Bright', category: AttributeCategory.ACIDITY, intensity: 0.9, description: 'Vibrant, sparkling citrus acidity' },
  { name: 'Mellow', category: AttributeCategory.ACIDITY, intensity: 0.2, description: 'Low, gentle acidity easy on the palate' },

  // SWEETNESS
  { name: 'Honeyed', category: AttributeCategory.SWEETNESS, intensity: 0.6, description: 'Golden honey sweetness lingering mid-palate' },
  { name: 'Brown Sugar', category: AttributeCategory.SWEETNESS, intensity: 0.8, description: 'Molasses and jaggery-like sweetness' },

  // BITTERNESS
  { name: 'Balanced', category: AttributeCategory.BITTERNESS, intensity: 0.4, description: 'Harmonious bitterness that anchors sweetness' },
  { name: 'Dark Cocoa', category: AttributeCategory.BITTERNESS, intensity: 0.7, description: 'Pleasant dark-chocolate roast bitterness' },
  { name: 'Bold', category: AttributeCategory.BITTERNESS, intensity: 0.95, description: 'Assertive, intense roast punch' },

  // FINISH
  { name: 'Clean Finish', category: AttributeCategory.FINISH, description: 'Crisp, refreshing aftertaste with no astringency' },
  { name: 'Lingering', category: AttributeCategory.FINISH, description: 'Long, sweet aromatic finish after each sip' },

  // OTHER
  { name: 'Approachable', category: AttributeCategory.OTHER, description: 'Easy-drinking profile suited to everyday brewing' },
  { name: 'Everyday Classic', category: AttributeCategory.OTHER, description: 'Familiar, reliable daily cup profile' },
];

const ROASTER_NAMES = [
  // Specialty roasters
  'Blue Tokai Coffee Roasters',
  'Subko Coffee',
  'Corridor Seven Coffee Roasters',
  'Dope Coffee',
  // Approachable & instant coffee brands
  'Nescafé',
  'Davidoff Café',
  'Sleepy Owl',
  'Continental Coffee',
];

const COFFEES: SeedCoffee[] = [
  {
    id: 'seed-coffee-blue-tokai-attikan',
    name: 'Attikan Estate',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Blue Tokai Coffee Roasters',
    origin: 'India',
    region: 'Chikmagalur, Karnataka',
    farm: 'Attikan Estate',
    altitude: '1500m',
    variety: 'S.795, Selection 9',
    processing: 'Washed',
    roast: 'Medium',
    attributes: [
      { name: 'Chocolate', strength: 4.5 },
      { name: 'Nutty', strength: 4.0 },
      { name: 'Smooth', strength: 4.2 },
      { name: 'Balanced', strength: 4.0 },
      { name: 'Approachable', strength: 4.5 },
    ],
  },
  {
    id: 'seed-coffee-blue-tokai-silver-oak',
    name: 'Silver Oak Café Blend',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Blue Tokai Coffee Roasters',
    origin: 'India',
    region: 'Karnataka',
    farm: null,
    altitude: '1200-1450m',
    variety: 'Arabica Blend',
    processing: 'Washed',
    roast: 'Medium-Dark',
    attributes: [
      { name: 'Caramel', strength: 4.2 },
      { name: 'Chocolate', strength: 4.0 },
      { name: 'Creamy', strength: 4.4 },
      { name: 'Roasted Almond', strength: 3.8 },
      { name: 'Everyday Classic', strength: 4.5 },
    ],
  },
  {
    id: 'seed-coffee-subko-ratnagiri',
    name: 'Sankalp Series: Ratnagiri',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Subko Coffee',
    origin: 'India',
    region: 'Bababudangiri, Chikmagalur',
    farm: 'Ratnagiri Estate',
    altitude: '1400m',
    variety: 'Catuai',
    processing: 'Natural',
    roast: 'Light',
    attributes: [
      { name: 'Berry', strength: 4.8 },
      { name: 'Floral', strength: 4.0 },
      { name: 'Bright', strength: 4.5 },
      { name: 'Silky', strength: 4.2 },
      { name: 'Lingering', strength: 4.4 },
    ],
  },
  {
    id: 'seed-coffee-subko-project-pearl',
    name: 'Project Pearl',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Subko Coffee',
    origin: 'India',
    region: 'Nilgiris, Tamil Nadu',
    farm: 'Pearl Mountain Estate',
    altitude: '1650m',
    variety: 'Kent, Peaberry',
    processing: 'Honey',
    roast: 'Light-Medium',
    attributes: [
      { name: 'Honeyed', strength: 4.5 },
      { name: 'Citrus', strength: 4.1 },
      { name: 'Crisp', strength: 4.2 },
      { name: 'Clean Finish', strength: 4.4 },
    ],
  },
  {
    id: 'seed-coffee-corridor-seven-augustus',
    name: 'Augustus',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Corridor Seven Coffee Roasters',
    origin: 'India',
    region: 'Chikmagalur, Karnataka',
    farm: 'Hoovinhackloo Estate',
    altitude: '1300m',
    variety: 'Chandragiri',
    processing: 'Washed',
    roast: 'Medium-Dark',
    attributes: [
      { name: 'Dark Cocoa', strength: 4.4 },
      { name: 'Brown Sugar', strength: 4.1 },
      { name: 'Full-Bodied', strength: 4.5 },
      { name: 'Creamy', strength: 4.0 },
    ],
  },
  {
    id: 'seed-coffee-corridor-seven-kerehaklu',
    name: 'Kerehaklu Estate Micro-Lot',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Corridor Seven Coffee Roasters',
    origin: 'India',
    region: 'Chikmagalur, Karnataka',
    farm: 'Kerehaklu Estate',
    altitude: '1450m',
    variety: 'Selection 9',
    processing: 'Anaerobic Natural',
    roast: 'Light',
    attributes: [
      { name: 'Berry', strength: 4.6 },
      { name: 'Spiced', strength: 3.7 },
      { name: 'Bright', strength: 4.4 },
      { name: 'Lingering', strength: 4.3 },
    ],
  },
  {
    id: 'seed-coffee-dope-roast-black',
    name: 'Roast & Ground — Black',
    format: CoffeeFormat.GROUND,
    roasterName: 'Dope Coffee',
    origin: 'India',
    region: 'Chikmagalur, Karnataka',
    farm: null,
    altitude: '1250m',
    variety: 'Arabica & Robusta Blend',
    processing: 'Washed',
    roast: 'Dark',
    attributes: [
      { name: 'Bold', strength: 4.8 },
      { name: 'Dark Cocoa', strength: 4.5 },
      { name: 'Full-Bodied', strength: 4.6 },
      { name: 'Sweet Cocoa', strength: 3.8 },
    ],
  },
  {
    id: 'seed-coffee-dope-yirgacheffe',
    name: 'Yirgacheffe Reserve',
    format: CoffeeFormat.WHOLE_BEAN,
    roasterName: 'Dope Coffee',
    origin: 'Ethiopia',
    region: 'Gedeb, Yirgacheffe',
    farm: 'Halo Beriti',
    altitude: '2050m',
    variety: 'Ethiopian Heirloom',
    processing: 'Washed',
    roast: 'Light',
    attributes: [
      { name: 'Jasmine', strength: 4.7 },
      { name: 'Citrus', strength: 4.6 },
      { name: 'Floral', strength: 4.8 },
      { name: 'Silky', strength: 4.3 },
      { name: 'Clean Finish', strength: 4.7 },
    ],
  },
  {
    id: 'seed-coffee-nescafe-classic',
    name: 'Nescafé Classic',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Nescafé',
    origin: 'Multi-Origin Blend',
    region: 'Global Blend',
    farm: null,
    altitude: null,
    variety: 'Robusta & Arabica Blend',
    processing: 'Spray-Dried Instant',
    roast: 'Medium-Dark',
    attributes: [
      { name: 'Bold', strength: 4.2 },
      { name: 'Dark Cocoa', strength: 3.8 },
      { name: 'Everyday Classic', strength: 4.9 },
      { name: 'Approachable', strength: 4.6 },
    ],
  },
  {
    id: 'seed-coffee-nescafe-gold',
    name: 'Nescafé Gold',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Nescafé',
    origin: 'Multi-Origin Blend',
    region: 'Global Blend',
    farm: null,
    altitude: null,
    variety: 'Arabica & Robusta Blend',
    processing: 'Freeze-Dried Instant',
    roast: 'Medium',
    attributes: [
      { name: 'Smooth', strength: 4.6 },
      { name: 'Caramel', strength: 3.9 },
      { name: 'Mellow', strength: 4.2 },
      { name: 'Balanced', strength: 4.1 },
      { name: 'Approachable', strength: 4.8 },
    ],
  },
  {
    id: 'seed-coffee-davidoff-rich-aroma',
    name: 'Davidoff Rich Aroma',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Davidoff Café',
    origin: 'South America & East Africa',
    region: 'Multi-Region',
    farm: null,
    altitude: null,
    variety: '100% Arabica',
    processing: 'Freeze-Dried Instant',
    roast: 'Medium-Dark',
    attributes: [
      { name: 'Chocolate', strength: 4.1 },
      { name: 'Spiced', strength: 3.6 },
      { name: 'Sweet Cocoa', strength: 4.3 },
      { name: 'Full-Bodied', strength: 4.0 },
      { name: 'Lingering', strength: 3.9 },
    ],
  },
  {
    id: 'seed-coffee-davidoff-fine-aroma',
    name: 'Davidoff Fine Aroma',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Davidoff Café',
    origin: 'Central & South America',
    region: 'Multi-Region',
    farm: null,
    altitude: null,
    variety: '100% Arabica',
    processing: 'Freeze-Dried Instant',
    roast: 'Medium',
    attributes: [
      { name: 'Crisp', strength: 3.9 },
      { name: 'Honeyed', strength: 3.8 },
      { name: 'Floral', strength: 3.5 },
      { name: 'Smooth', strength: 4.4 },
      { name: 'Clean Finish', strength: 4.2 },
    ],
  },
  {
    id: 'seed-coffee-sleepy-owl-instant',
    name: 'Sleepy Owl Original Instant',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Sleepy Owl',
    origin: 'India',
    region: 'Chikmagalur, Karnataka',
    farm: null,
    altitude: '1200m',
    variety: '100% Arabica',
    processing: 'Microground Instant',
    roast: 'Medium',
    attributes: [
      { name: 'Nutty', strength: 4.1 },
      { name: 'Caramel', strength: 4.0 },
      { name: 'Creamy', strength: 4.3 },
      { name: 'Mellow', strength: 4.2 },
      { name: 'Approachable', strength: 4.7 },
    ],
  },
  {
    id: 'seed-coffee-continental-xtra',
    name: 'Continental Xtra Instant',
    format: CoffeeFormat.INSTANT,
    roasterName: 'Continental Coffee',
    origin: 'India',
    region: 'South India',
    farm: null,
    altitude: null,
    variety: 'Coffee-Chicory Blend',
    processing: 'Granulated Instant',
    roast: 'Medium-Dark',
    attributes: [
      { name: 'Bold', strength: 4.5 },
      { name: 'Brown Sugar', strength: 3.9 },
      { name: 'Full-Bodied', strength: 4.4 },
      { name: 'Everyday Classic', strength: 4.7 },
    ],
  },
];

async function main() {
  const attributeByName = new Map<string, string>();
  for (const attr of ATTRIBUTES) {
    const saved = await prisma.attribute.upsert({
      where: { name: attr.name },
      update: {
        category: attr.category,
        description: attr.description,
        intensity: attr.intensity ?? null,
      },
      create: {
        name: attr.name,
        category: attr.category,
        description: attr.description,
        intensity: attr.intensity ?? null,
      },
      select: { id: true, name: true },
    });
    attributeByName.set(saved.name, saved.id);
  }

  const roasterByName = new Map<string, string>();
  for (const name of ROASTER_NAMES) {
    const saved = await prisma.roaster.upsert({
      where: { name },
      update: {},
      create: { name },
      select: { id: true, name: true },
    });
    roasterByName.set(saved.name, saved.id);
  }

  let coffeeAttributeCount = 0;
  for (const coffee of COFFEES) {
    const roasterId = roasterByName.get(coffee.roasterName);
    if (!roasterId) {
      throw new Error(`Missing seeded roaster '${coffee.roasterName}'`);
    }

    await prisma.coffee.upsert({
      where: { id: coffee.id },
      update: {
        name: coffee.name,
        format: coffee.format,
        roasterId,
        origin: coffee.origin,
        region: coffee.region,
        farm: coffee.farm,
        altitude: coffee.altitude,
        variety: coffee.variety,
        processing: coffee.processing,
        roast: coffee.roast,
        source: CoffeeSource.OFFICIAL,
        reviewStatus: CoffeeReviewStatus.VERIFIED,
      },
      create: {
        id: coffee.id,
        name: coffee.name,
        format: coffee.format,
        roasterId,
        origin: coffee.origin,
        region: coffee.region,
        farm: coffee.farm,
        altitude: coffee.altitude,
        variety: coffee.variety,
        processing: coffee.processing,
        roast: coffee.roast,
        source: CoffeeSource.OFFICIAL,
        reviewStatus: CoffeeReviewStatus.VERIFIED,
      },
    });

    for (const attrLink of coffee.attributes) {
      const attributeId = attributeByName.get(attrLink.name);
      if (!attributeId) {
        throw new Error(`Missing seeded attribute '${attrLink.name}'`);
      }

      await prisma.coffeeAttribute.upsert({
        where: {
          coffeeId_attributeId: {
            coffeeId: coffee.id,
            attributeId,
          },
        },
        update: { strength: attrLink.strength },
        create: {
          coffeeId: coffee.id,
          attributeId,
          strength: attrLink.strength,
        },
      });
      coffeeAttributeCount += 1;
    }
  }

  // Every coffee, not only seeded ones: this also backfills rows created before searchText existed.
  const allCoffees = await prisma.coffee.findMany({ select: { id: true } });
  for (const { id } of allCoffees) {
    await refreshCoffeeSearchText(prisma, id);
  }

  const [totalAttributes, totalRoasters, totalCoffees, totalCoffeeAttributes, unclassified, unsearchable, scaledAttributes] = await Promise.all([
    prisma.attribute.count(),
    prisma.roaster.count(),
    prisma.coffee.count({
      where: {
        source: CoffeeSource.OFFICIAL,
        reviewStatus: CoffeeReviewStatus.VERIFIED,
      },
    }),
    prisma.coffeeAttribute.count(),
    prisma.coffee.count({ where: { format: null } }),
    prisma.coffee.count({ where: { searchText: '' } }),
    prisma.attribute.count({ where: { intensity: { not: null } } }),
  ]);

  console.log(
    `Seeded BrewQuest catalog: attributes=${totalAttributes} (upserted ${ATTRIBUTES.length}), roasters=${totalRoasters} (upserted ${ROASTER_NAMES.length}), verified_official_coffees=${totalCoffees} (upserted ${COFFEES.length}), coffee_attributes=${totalCoffeeAttributes} (upserted ${coffeeAttributeCount}), search_text_checked=${allCoffees.length}, without_format=${unclassified}, without_search_text=${unsearchable}, attributes_with_intensity=${scaledAttributes}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

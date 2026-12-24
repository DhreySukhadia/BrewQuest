/**
 * Exact TypeScript contracts matching the V1 NestJS API (`apps/api/src/modules/*`)
 * and Prisma schema (`packages/db/prisma/schema.prisma`).
 */

export type Role = 'USER' | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export type ExperienceTier = 'BEGINNER' | 'INSTANT_LOVER' | 'EXPLORER' | 'ENTHUSIAST';

export type AttributeCategory =
  | 'FLAVOR'
  | 'AROMA'
  | 'BODY'
  | 'ACIDITY'
  | 'SWEETNESS'
  | 'BITTERNESS'
  | 'FINISH'
  | 'OTHER';

export type CoffeeSource = 'OFFICIAL' | 'COMMUNITY' | 'USER_CUSTOM';

export type CoffeeReviewStatus = 'DRAFT' | 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED' | 'MERGED';

export type ReviewableCoffeeStatus = 'VERIFIED' | 'REJECTED';

export type CoffeeFormat = 'INSTANT' | 'WHOLE_BEAN' | 'GROUND';

export type BrewMethod =
  | 'INSTANT'
  | 'SOUTH_INDIAN_FILTER'
  | 'CAFE_ORDER'
  | 'ESPRESSO'
  | 'POUR_OVER'
  | 'FRENCH_PRESS'
  | 'MOKA_POT'
  | 'AEROPRESS'
  | 'COLD_BREW'
  | 'OTHER';

export type PassportCardLevel = 'DISCOVERED' | 'FAMILIAR' | 'SIGNATURE';

export type PassportBadgeCode =
  | 'FIRST_CUP'
  | 'COLLECTOR_5'
  | 'COLLECTOR_10'
  | 'ROASTERS_3'
  | 'ROASTERS_6'
  | 'METHODS_3'
  | 'METHODS_6'
  | 'FLAVORS_3'
  | 'FLAVORS_6'
  | 'INSTANT_3';

export type CoffeeDnaStage = 'BASELINE' | 'FORMING' | 'TAKING_SHAPE' | 'ESTABLISHED';

export type RecommendationBasis = 'PERSONALIZED' | 'BASELINE';

export type RecommendationReasonCode =
  | 'SIMILAR_TO'
  | 'TASTE_MATCH'
  | 'ONBOARDING'
  | 'FORMAT_FIT'
  | 'EASY_START'
  | 'PROVENANCE'
  | 'NEW_NOTE'
  | 'PERSONA_BASELINE';

export type CoffeeSearchSort = 'relevance' | 'name' | 'newest';

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  profilePicture: string | null;
  role: Role;
  status: AccountStatus;
  experienceTier: ExperienceTier;
  createdAt: string;
  updatedAt: string;
}

export interface RoasterSummary {
  id: string;
  name: string;
}

export interface Roaster extends RoasterSummary {
  createdAt: string;
  updatedAt: string;
}

export interface Attribute {
  id: string;
  name: string;
  category: AttributeCategory;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CoffeeAttributeSummary {
  id: string;
  name: string;
  category: AttributeCategory;
  strength: number | null;
}

export interface CoffeeAttributeRelation {
  coffeeId: string;
  attributeId: string;
  strength: number | null;
  createdAt: string;
  attribute: {
    id: string;
    name: string;
    category: AttributeCategory;
    description: string | null;
  };
}

export interface Coffee {
  id: string;
  name: string;
  format: CoffeeFormat | null;
  roasterId: string | null;
  roaster: RoasterSummary | null;
  origin: string | null;
  region: string | null;
  farm: string | null;
  altitude: string | null;
  variety: string | null;
  processing: string | null;
  roast: string | null;
  source: CoffeeSource;
  createdAt: string;
  updatedAt: string;
}

export interface CoffeeWithAttributes extends Coffee {
  attributes: CoffeeAttributeSummary[];
}

export interface CoffeePickerItem extends CoffeeWithAttributes {
  isMine: boolean;
}

export interface CreateCoffeeInput {
  name: string;
  roasterId?: string;
  origin?: string;
  region?: string;
  farm?: string;
  altitude?: string;
  variety?: string;
  processing?: string;
  roast?: string;
}

export interface CoffeeAttributeInput {
  attributeId: string;
  strength?: number | null;
}

export interface ReviewCoffeeInput {
  reviewStatus: ReviewableCoffeeStatus;
  reviewNotes?: string;
  format?: CoffeeFormat;
  attributes?: CoffeeAttributeInput[];
}

export interface CreateCustomCoffeeInput extends CreateCoffeeInput {
  format: CoffeeFormat;
  attributes?: CoffeeAttributeInput[];
}

export interface UpdateCustomCoffeeInput {
  name?: string;
  roasterId?: string | null;
  origin?: string | null;
  region?: string | null;
  farm?: string | null;
  altitude?: string | null;
  variety?: string | null;
  processing?: string | null;
  roast?: string | null;
  format?: CoffeeFormat;
  attributes?: CoffeeAttributeInput[];
}

export interface SearchCoffeesQuery extends PaginationParams {
  q?: string;
  roasterId?: string;
  format?: CoffeeFormat[];
  attributeId?: string[];
  category?: AttributeCategory;
  sort?: CoffeeSearchSort;
}

export interface BrewLogCoffeeSummary {
  id: string;
  name: string;
  format: CoffeeFormat | null;
  source: CoffeeSource;
  roaster: RoasterSummary | null;
}

export interface BrewLog {
  id: string;
  brewMethod: BrewMethod;
  rating: number;
  brewedAt: string;
  tastingNotes: string | null;
  coffeeDoseGrams: number | null;
  waterAmountMl: number | null;
  waterTempCelsius: number | null;
  brewTimeSeconds: number | null;
  grindSize: string | null;
  createdAt: string;
  updatedAt: string;
  coffee: BrewLogCoffeeSummary;
}

export interface BrewLogsQuery extends PaginationParams {
  coffeeId?: string;
  brewMethod?: BrewMethod;
}

export interface BrewLogDetailsInput {
  brewedAt?: string;
  tastingNotes?: string | null;
  coffeeDoseGrams?: number | null;
  waterAmountMl?: number | null;
  waterTempCelsius?: number | null;
  brewTimeSeconds?: number | null;
  grindSize?: string | null;
}

export interface CreateBrewLogInput extends BrewLogDetailsInput {
  coffeeId: string;
  brewMethod: BrewMethod;
  rating: number;
}

export interface UpdateBrewLogInput extends BrewLogDetailsInput {
  coffeeId?: string;
  brewMethod?: BrewMethod;
  rating?: number;
}

export interface PassportCard {
  coffee: CoffeeWithAttributes;
  level: PassportCardLevel;
  brewCount: number;
  firstBrewedAt: string;
  lastBrewedAt: string;
}

export interface PassportBadgeUnlock {
  code: PassportBadgeCode;
  awardedAt: string;
}

export interface PassportUnlocks {
  card: PassportCard | null;
  badges: PassportBadgeUnlock[];
}

export interface BrewLogWriteResult {
  brewLog: BrewLog;
  unlocked: PassportUnlocks;
}

export interface PassportRoasterStamp {
  roaster: RoasterSummary;
  collected: number;
  total: number;
}

export interface PassportBadgeProgress {
  code: PassportBadgeCode;
  earned: boolean;
  awardedAt: string | null;
  progress: number;
  target: number;
}

export interface PassportResponse {
  summary: {
    collected: number;
    total: number;
  };
  cards: PassportCard[];
  roasterStamps: PassportRoasterStamp[];
  badges: PassportBadgeProgress[];
}

export interface CoffeeDnaTopAttribute {
  id: string;
  name: string;
  score: number;
}

export interface CoffeeDnaDimension {
  category: AttributeCategory;
  liking: number | null;
  level: number | null;
  topAttributes: CoffeeDnaTopAttribute[];
}

export interface CoffeeDnaResponse {
  stage: CoffeeDnaStage;
  persona: ExperienceTier;
  logCount: number;
  onboardedAt: string | null;
  /** Saved onboarding answers. A PUT to /coffee-dna/preferences replaces both lists. */
  likedAttributeIds: string[];
  dislikedAttributeIds: string[];
  dimensions: CoffeeDnaDimension[];
  habits: {
    instantShare: number | null;
    favoriteMethod: BrewMethod | null;
  };
}

export interface UpdateCoffeePreferencesInput {
  experienceTier: ExperienceTier;
  likedAttributeIds: string[];
  dislikedAttributeIds: string[];
}

export interface RecommendationReason {
  code: RecommendationReasonCode;
  text: string;
}

export interface RecommendationPick {
  coffee: CoffeeWithAttributes;
  matchScore: number;
  isRevisit: boolean;
  reasons: RecommendationReason[];
}

export interface StretchRecommendation {
  coffee: CoffeeWithAttributes;
  matchScore: number;
  newAttributes: string[];
  reasons: RecommendationReason[];
}

export interface RecommendationsResponse {
  basis: RecommendationBasis;
  persona: ExperienceTier;
  picks: RecommendationPick[];
  stretch: StretchRecommendation | null;
}

-- CreateEnum
CREATE TYPE "BrewMethod" AS ENUM ('INSTANT', 'SOUTH_INDIAN_FILTER', 'CAFE_ORDER', 'ESPRESSO', 'POUR_OVER', 'FRENCH_PRESS', 'MOKA_POT', 'AEROPRESS', 'COLD_BREW', 'OTHER');

-- CreateTable
CREATE TABLE "brew_log" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "coffeeId" TEXT NOT NULL,
    "brewMethod" "BrewMethod" NOT NULL,
    "rating" INTEGER NOT NULL,
    "brewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tastingNotes" VARCHAR(2000),
    "coffeeDoseGrams" DOUBLE PRECISION,
    "waterAmountMl" INTEGER,
    "waterTempCelsius" INTEGER,
    "brewTimeSeconds" INTEGER,
    "grindSize" VARCHAR(50),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brew_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passport_entry" (
    "userId" TEXT NOT NULL,
    "coffeeId" TEXT NOT NULL,
    "brewCount" INTEGER NOT NULL,
    "firstBrewedAt" TIMESTAMP(3) NOT NULL,
    "lastBrewedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "passport_entry_pkey" PRIMARY KEY ("userId","coffeeId")
);

-- CreateTable
CREATE TABLE "passport_badge" (
    "userId" TEXT NOT NULL,
    "badgeCode" VARCHAR(40) NOT NULL,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "passport_badge_pkey" PRIMARY KEY ("userId","badgeCode")
);

-- CreateIndex
CREATE INDEX "brew_log_userId_brewedAt_idx" ON "brew_log"("userId", "brewedAt" DESC);

-- CreateIndex
CREATE INDEX "brew_log_userId_coffeeId_idx" ON "brew_log"("userId", "coffeeId");

-- CreateIndex
CREATE INDEX "brew_log_coffeeId_idx" ON "brew_log"("coffeeId");

-- CreateIndex
CREATE INDEX "passport_entry_coffeeId_idx" ON "passport_entry"("coffeeId");

-- AddForeignKey
ALTER TABLE "brew_log" ADD CONSTRAINT "brew_log_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brew_log" ADD CONSTRAINT "brew_log_coffeeId_fkey" FOREIGN KEY ("coffeeId") REFERENCES "coffee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passport_entry" ADD CONSTRAINT "passport_entry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passport_entry" ADD CONSTRAINT "passport_entry_coffeeId_fkey" FOREIGN KEY ("coffeeId") REFERENCES "coffee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passport_badge" ADD CONSTRAINT "passport_badge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prisma cannot express CHECK constraints in the schema.
ALTER TABLE "brew_log" ADD CONSTRAINT "brew_log_rating_check" CHECK ("rating" BETWEEN 1 AND 5);

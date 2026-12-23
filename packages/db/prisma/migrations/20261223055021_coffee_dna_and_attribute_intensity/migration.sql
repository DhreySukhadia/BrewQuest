-- AlterTable
ALTER TABLE "attribute" ADD COLUMN     "intensity" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "user_coffee_dna" (
    "userId" TEXT NOT NULL,
    "likedAttributeIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dislikedAttributeIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onboardedAt" TIMESTAMP(3),
    "engineVersion" INTEGER NOT NULL DEFAULT 0,
    "evidence" JSONB NOT NULL DEFAULT '{}',
    "logCount" INTEGER NOT NULL DEFAULT 0,
    "totalWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "instantWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "favoriteMethod" "BrewMethod",
    "computedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_coffee_dna_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "user_coffee_dna" ADD CONSTRAINT "user_coffee_dna_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

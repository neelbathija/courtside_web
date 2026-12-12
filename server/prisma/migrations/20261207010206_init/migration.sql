-- CreateTable
CREATE TABLE "SavedMatchup" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "teamAAbbreviation" TEXT NOT NULL,
    "teamAName" TEXT NOT NULL,
    "teamBAbbreviation" TEXT NOT NULL,
    "teamBName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedMatchup_pkey" PRIMARY KEY ("id")
);

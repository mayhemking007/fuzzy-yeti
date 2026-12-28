CREATE TYPE "Category" AS ENUM ('bug','feature','usability','general');
CREATE TYPE "Status" AS ENUM ('open','closed');
CREATE TABLE "Feedback" (
  id UUID PRIMARY KEY,
  category "Category" NOT NULL,
  message VARCHAR(5000) NOT NULL,
  email VARCHAR(254),
  tool TEXT,
  status "Status" NOT NULL DEFAULT 'open',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Feedback_createdAt_idx" ON "Feedback" ("createdAt");

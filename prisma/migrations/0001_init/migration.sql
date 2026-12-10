-- CreateEnum
CREATE TYPE "PhotoStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN');

-- CreateEnum
CREATE TYPE "PoemCategory" AS ENUM ('HAFEZ_FORTUNE', 'HAFEZ', 'SAADI', 'RUMI', 'WINTER_NIGHT', 'SHORT_QUOTE');

-- CreateEnum
CREATE TYPE "FactCategory" AS ENUM ('TRADITIONAL_RIDDLE', 'HISTORY', 'CITY_CUSTOMS', 'CHELLEH_STORIES', 'SYMBOLS');

-- CreateEnum
CREATE TYPE "HackathonStatus" AS ENUM ('REGISTERED', 'SUBMITTED', 'APPROVED', 'REJECTED', 'WINNER');

-- CreateEnum
CREATE TYPE "GameRoomStatus" AS ENUM ('WAITING', 'PLAYING', 'SCORING', 'FINISHED', 'CLOSED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "username" TEXT,
    "passwordHash" TEXT,
    "email" TEXT,
    "birthDateShamsi" TEXT,
    "googleId" TEXT,
    "avatarUrl" TEXT,
    "phone" TEXT,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_verifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "phone" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_submissions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "caption" TEXT,
    "imageUrl" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "status" "PhotoStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "photo_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_contest_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "isEligible" BOOLEAN NOT NULL DEFAULT false,
    "isWinner" BOOLEAN NOT NULL DEFAULT false,
    "drawnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_contest_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riddles" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "acceptedAnswers" TEXT[],
    "hint" TEXT,
    "points" INTEGER NOT NULL DEFAULT 10,
    "timeLimitSec" INTEGER NOT NULL DEFAULT 60,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "isTieBreaker" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "riddles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riddle_answers" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "riddleId" TEXT NOT NULL,
    "submittedText" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "responseMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "riddle_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riddle_scores" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalPoints" INTEGER NOT NULL DEFAULT 0,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "answeredCount" INTEGER NOT NULL DEFAULT 0,
    "totalTimeMs" INTEGER NOT NULL DEFAULT 0,
    "isWinner" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "riddle_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_rooms" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "hostSocketId" TEXT,
    "hostName" TEXT NOT NULL,
    "status" "GameRoomStatus" NOT NULL DEFAULT 'WAITING',
    "maxPlayers" INTEGER NOT NULL DEFAULT 10,
    "totalRounds" INTEGER NOT NULL DEFAULT 5,
    "roundDurationSec" INTEGER NOT NULL DEFAULT 90,
    "categories" TEXT[],
    "currentRound" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_players" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "socketId" TEXT,
    "displayName" TEXT NOT NULL,
    "isHost" BOOLEAN NOT NULL DEFAULT false,
    "isOnline" BOOLEAN NOT NULL DEFAULT true,
    "totalScore" INTEGER NOT NULL DEFAULT 0,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_rounds" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "letter" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_answers" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "answerText" TEXT NOT NULL,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "isUnique" BOOLEAN NOT NULL DEFAULT false,
    "score" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poems" (
    "id" TEXT NOT NULL,
    "ghazalNumber" INTEGER,
    "title" TEXT NOT NULL,
    "poet" TEXT NOT NULL,
    "category" "PoemCategory" NOT NULL,
    "content" TEXT NOT NULL,
    "interpretation" TEXT,
    "likesCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "poems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yalda_facts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "FactCategory" NOT NULL,
    "content" TEXT NOT NULL,
    "answer" TEXT,
    "likesCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "yalda_facts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "greeting_cards" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "themeColor" TEXT NOT NULL DEFAULT '#641E2B',
    "accentColor" TEXT NOT NULL DEFAULT '#D5AD68',
    "badgeText" TEXT NOT NULL DEFAULT 'یلدای ۱۴۰۵ • وُنار',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "greeting_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_activity_logs" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contest_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contest_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hackathon_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicNumber" INTEGER NOT NULL,
    "topicLockedAt" TIMESTAMP(3) NOT NULL,
    "freeTopicProposal" TEXT,
    "proposalApproved" BOOLEAN NOT NULL DEFAULT false,
    "repoUrl" TEXT,
    "submittedAt" TIMESTAMP(3),
    "rubricScores" JSONB,
    "rawScore" DOUBLE PRECISION,
    "multiplier" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "finalScore" DOUBLE PRECISION,
    "status" "HackathonStatus" NOT NULL DEFAULT 'REGISTERED',
    "judgeNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hackathon_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poem_likes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "poemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "poem_likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fact_likes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "factId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fact_likes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "otp_verifications_phone_createdAt_idx" ON "otp_verifications"("phone", "createdAt");

-- CreateIndex
CREATE INDEX "photo_submissions_status_createdAt_idx" ON "photo_submissions"("status", "createdAt");

-- CreateIndex
CREATE INDEX "photo_submissions_userId_idx" ON "photo_submissions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "photo_contest_entries_userId_key" ON "photo_contest_entries"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "photo_contest_entries_submissionId_key" ON "photo_contest_entries"("submissionId");

-- CreateIndex
CREATE INDEX "photo_contest_entries_isEligible_isWinner_idx" ON "photo_contest_entries"("isEligible", "isWinner");

-- CreateIndex
CREATE INDEX "riddles_isActive_orderIndex_idx" ON "riddles"("isActive", "orderIndex");

-- CreateIndex
CREATE INDEX "riddle_answers_riddleId_idx" ON "riddle_answers"("riddleId");

-- CreateIndex
CREATE UNIQUE INDEX "riddle_answers_userId_riddleId_key" ON "riddle_answers"("userId", "riddleId");

-- CreateIndex
CREATE UNIQUE INDEX "riddle_scores_userId_key" ON "riddle_scores"("userId");

-- CreateIndex
CREATE INDEX "riddle_scores_totalPoints_totalTimeMs_idx" ON "riddle_scores"("totalPoints" DESC, "totalTimeMs" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "game_rooms_code_key" ON "game_rooms"("code");

-- CreateIndex
CREATE INDEX "game_rooms_status_updatedAt_idx" ON "game_rooms"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "game_players_roomId_idx" ON "game_players"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX "game_rounds_roomId_roundNumber_key" ON "game_rounds"("roomId", "roundNumber");

-- CreateIndex
CREATE UNIQUE INDEX "game_answers_roundId_playerId_category_key" ON "game_answers"("roundId", "playerId", "category");

-- CreateIndex
CREATE INDEX "poems_category_isActive_idx" ON "poems"("category", "isActive");

-- CreateIndex
CREATE INDEX "yalda_facts_category_isActive_idx" ON "yalda_facts"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "admins_username_key" ON "admins"("username");

-- CreateIndex
CREATE INDEX "admin_activity_logs_createdAt_idx" ON "admin_activity_logs"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "admin_activity_logs_adminId_idx" ON "admin_activity_logs"("adminId");

-- CreateIndex
CREATE UNIQUE INDEX "contest_settings_key_key" ON "contest_settings"("key");

-- CreateIndex
CREATE UNIQUE INDEX "hackathon_entries_userId_key" ON "hackathon_entries"("userId");

-- CreateIndex
CREATE INDEX "hackathon_entries_status_finalScore_idx" ON "hackathon_entries"("status", "finalScore" DESC);

-- CreateIndex
CREATE INDEX "poem_likes_poemId_idx" ON "poem_likes"("poemId");

-- CreateIndex
CREATE UNIQUE INDEX "poem_likes_userId_poemId_key" ON "poem_likes"("userId", "poemId");

-- CreateIndex
CREATE INDEX "fact_likes_factId_idx" ON "fact_likes"("factId");

-- CreateIndex
CREATE UNIQUE INDEX "fact_likes_userId_factId_key" ON "fact_likes"("userId", "factId");

-- AddForeignKey
ALTER TABLE "otp_verifications" ADD CONSTRAINT "otp_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_submissions" ADD CONSTRAINT "photo_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_submissions" ADD CONSTRAINT "photo_submissions_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_contest_entries" ADD CONSTRAINT "photo_contest_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_contest_entries" ADD CONSTRAINT "photo_contest_entries_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "photo_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riddle_answers" ADD CONSTRAINT "riddle_answers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riddle_answers" ADD CONSTRAINT "riddle_answers_riddleId_fkey" FOREIGN KEY ("riddleId") REFERENCES "riddles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riddle_scores" ADD CONSTRAINT "riddle_scores_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_players" ADD CONSTRAINT "game_players_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "game_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "game_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_answers" ADD CONSTRAINT "game_answers_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "game_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_answers" ADD CONSTRAINT "game_answers_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "game_players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_activity_logs" ADD CONSTRAINT "admin_activity_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hackathon_entries" ADD CONSTRAINT "hackathon_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poem_likes" ADD CONSTRAINT "poem_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "poem_likes" ADD CONSTRAINT "poem_likes_poemId_fkey" FOREIGN KEY ("poemId") REFERENCES "poems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fact_likes" ADD CONSTRAINT "fact_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fact_likes" ADD CONSTRAINT "fact_likes_factId_fkey" FOREIGN KEY ("factId") REFERENCES "yalda_facts"("id") ON DELETE CASCADE ON UPDATE CASCADE;


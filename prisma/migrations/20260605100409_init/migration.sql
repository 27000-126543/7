-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'RESEARCHER',
    "researchGroupId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_researchGroupId_fkey" FOREIGN KEY ("researchGroupId") REFERENCES "ResearchGroup" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ResearchGroup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "leaderId" TEXT NOT NULL,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "consecutiveImaginaryCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ResearchGroup_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CrystalStructure" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "formula" TEXT NOT NULL,
    "spaceGroup" TEXT NOT NULL,
    "spaceGroupNumber" INTEGER NOT NULL,
    "lattice" JSONB NOT NULL,
    "atoms" JSONB NOT NULL,
    "needsSupercell" BOOLEAN NOT NULL DEFAULT false,
    "supercellMatrix" JSONB,
    "cifData" TEXT,
    "poscarData" TEXT
);

-- CreateTable
CREATE TABLE "CalculationTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "researchGroupId" TEXT NOT NULL,
    "crystalStructureId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_SUBMIT',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "amplitude" REAL NOT NULL DEFAULT 0.01,
    "amplitudeAdjustmentCount" INTEGER NOT NULL DEFAULT 0,
    "amplitudeAdjustmentHistory" JSONB NOT NULL DEFAULT [],
    "imaginaryFrequencyCount" INTEGER NOT NULL DEFAULT 0,
    "minImaginaryFreq" REAL,
    "hasUnresolvedImaginaryFreq" BOOLEAN NOT NULL DEFAULT false,
    "parameters" JSONB NOT NULL,
    "results" JSONB,
    "logs" JSONB NOT NULL DEFAULT [],
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CalculationTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CalculationTask_researchGroupId_fkey" FOREIGN KEY ("researchGroupId") REFERENCES "ResearchGroup" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CalculationTask_crystalStructureId_fkey" FOREIGN KEY ("crystalStructureId") REFERENCES "CrystalStructure" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Approval" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "taskId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_LEADER',
    "leaderId" TEXT,
    "directorId" TEXT,
    "leaderComments" TEXT,
    "directorComments" TEXT,
    "leaderApprovedAt" DATETIME,
    "directorApprovedAt" DATETIME,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Approval_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "CalculationTask" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Approval_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Approval_directorId_fkey" FOREIGN KEY ("directorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaterialDatabase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "taskId" TEXT NOT NULL,
    "formula" TEXT NOT NULL,
    "spaceGroup" TEXT NOT NULL,
    "structureData" JSONB NOT NULL,
    "phononData" JSONB NOT NULL,
    "thermodynamicData" JSONB NOT NULL,
    "approvalId" TEXT NOT NULL,
    "archivedBy" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MaterialDatabase_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "CalculationTask" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MaterialDatabase_approvalId_fkey" FOREIGN KEY ("approvalId") REFERENCES "Approval" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Approval_taskId_key" ON "Approval"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialDatabase_taskId_key" ON "MaterialDatabase"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialDatabase_approvalId_key" ON "MaterialDatabase"("approvalId");

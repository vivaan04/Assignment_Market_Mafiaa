import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 10);

  const org1 = await prisma.user.upsert({
    where: { email: 'org1@example.com' },
    update: {},
    create: {
      name: 'Organizer One',
      email: 'org1@example.com',
      password,
      role: UserRole.ORGANIZER
    }
  });

  const org2 = await prisma.user.upsert({
    where: { email: 'org2@example.com' },
    update: {},
    create: {
      name: 'Organizer Two',
      email: 'org2@example.com',
      password,
      role: UserRole.ORGANIZER
    }
  });

  for (let i = 1; i <= 5; i++) {
    await prisma.user.upsert({
      where: { email: `user${i}@example.com` },
      update: {},
      create: {
        name: `User ${i}`,
        email: `user${i}@example.com`,
        password,
        role: UserRole.PARTICIPANT
      }
    });
  }

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  await prisma.competition.create({
    data: {
      title: 'Hackathon 1',
      description: 'First hackathon',
      tags: ['hackathon', 'code'],
      capacity: 50,
      regDeadline: tomorrow,
      startTime: tomorrow,
      createdById: org1.id
    }
  });

  await prisma.competition.create({
    data: {
      title: 'Design Contest',
      description: 'UI/UX contest',
      tags: ['design'],
      capacity: 30,
      regDeadline: tomorrow,
      startTime: tomorrow,
      createdById: org2.id
    }
  });
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PasswordService } from '../src/auth/password.service.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not defined`);
  }

  return value;
}

const connectionString = getRequiredEnv('DATABASE_URL');
const trainingPassword = getRequiredEnv('TRAINING_PASSWORD');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
const passwordService = new PasswordService();

const seedData = [
  {
    username: 'ahmad',
    tag: 'backend',
    task: {
      title: 'Build authentication API',
      description: 'Implement secure registration and login endpoints.',
      completed: true,
    },
  },
  {
    username: 'sara',
    tag: 'frontend',
    task: {
      title: 'Design tasks dashboard',
      description: 'Create a clear dashboard for tasks and their tags.',
      completed: false,
    },
  },
  {
    username: 'omar',
    tag: 'documentation',
    task: {
      title: 'Write API documentation',
      description: 'Document authentication, tasks, and tags endpoints.',
      completed: false,
    },
  },
  {
    username: 'lina',
    tag: 'devops',
    task: {
      title: 'Deploy training project',
      description: 'Prepare the application and database for deployment.',
      completed: false,
    },
  },
  {
    username: 'noor',
    tag: 'review',
    task: {
      title: 'Review pull requests',
      description: 'Review the latest changes and leave useful feedback.',
      completed: true,
    },
  },
] as const;

async function seed() {
  for (const data of seedData) {
    const passwordHash = await passwordService.hash(trainingPassword);

    await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.upsert({
        where: { username: data.username },
        update: { passwordHash },
        create: {
          username: data.username,
          passwordHash,
        },
      });

      await transaction.task.deleteMany({ where: { userId: user.id } });
      await transaction.tag.deleteMany({ where: { userId: user.id } });

      const tag = await transaction.tag.create({
        data: {
          name: data.tag,
          userId: user.id,
        },
      });

      const task = await transaction.task.create({
        data: {
          ...data.task,
          userId: user.id,
        },
      });

      await transaction.taskTag.create({
        data: {
          taskId: task.id,
          tagId: tag.id,
        },
      });
    });
  }
}

try {
  await seed();
} catch (error) {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

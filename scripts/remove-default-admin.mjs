// Supprime le compte administrateur par défaut des anciennes installations
// (admin@horizoninnovatech.com), pour basculer en compte unique créé par
// le propriétaire lors de sa première inscription.
// Usage : node scripts/remove-default-admin.mjs
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const before = await prisma.user.count();
  const res = await prisma.user.deleteMany({
    where: { email: "admin@horizoninnovatech.com" },
  });
  const after = await prisma.user.count();
  console.log(`Compte par défaut supprimé : ${res.count} ligne(s). Utilisateurs restants : ${after} (avant : ${before}).`);
} finally {
  await prisma.$disconnect();
}

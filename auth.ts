import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import authConfig from "./auth.config";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const creds = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1).max(200) });

// Hash descartável para gastar o mesmo tempo quando o e-mail não existe (evita enumerar usuários).
const DUMMY = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5H3k5m5nLw5yQ0mJmE0sWzR1l8Zp6KS";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(raw) {
        const p = creds.safeParse(raw);
        if (!p.success) return null;
        // 5 tentativas por e-mail a cada 10 min.
        if (!rateLimit(`login:${p.data.email}`, 5, 10 * 60_000)) return null;
        const user = await prisma.user.findUnique({ where: { email: p.data.email } });
        const ok = await bcrypt.compare(p.data.password, user?.passwordHash ?? DUMMY);
        return user && ok ? { id: user.id, email: user.email, name: user.name } : null;
      },
    }),
  ],
});

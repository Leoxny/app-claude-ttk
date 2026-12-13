import type { NextAuthConfig } from "next-auth";

// Parte edge-safe (middleware): sem Prisma nem bcrypt.
export default {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const logged = !!auth?.user;
      const onLogin = request.nextUrl.pathname.startsWith("/login");
      if (onLogin) return logged ? Response.redirect(new URL("/dashboard", request.nextUrl)) : true;
      return logged;
    },
    jwt({ token, user }) { if (user?.id) token.uid = user.id; return token; },
    session({ session, token }) { if (token.uid) session.user.id = token.uid as string; return session; },
  },
} satisfies NextAuthConfig;

import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentBusiness = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const business = await ctx.db
      .query("businesses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return business;
  },
});

export const createBusiness = mutation({
  args: {
    name: v.string(),
    type: v.union(v.literal("restaurant"), v.literal("commerce"), v.literal("service")),
    phone: v.string(),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Check if user already has a business
    const existing = await ctx.db
      .query("businesses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existing) {
      throw new Error("Vous avez déjà un établissement enregistré");
    }

    const businessId = await ctx.db.insert("businesses", {
      userId,
      name: args.name,
      type: args.type,
      phone: args.phone,
      address: args.address,
      smsCredits: 100, // Freemium: 100 SMS gratuits
      totalSmsSent: 0,
    });

    // Create default templates
    await createDefaultTemplates(ctx, businessId, args.type);

    return businessId;
  },
});

async function createDefaultTemplates(ctx: any, businessId: any, businessType: string) {
  const templates = [
    {
      name: "Promotion Flash",
      category: "promotion" as const,
      content: "🔥 PROMO FLASH ! -20% sur tous nos produits aujourd'hui seulement ! Venez vite ! [NOM_ETABLISSEMENT]",
      isDefault: true,
    },
    {
      name: "Menu du Jour",
      category: "menu_jour" as const,
      content: "🍽️ Menu du jour : [PLAT] à [PRIX]€. Réservez au [TELEPHONE]. [NOM_ETABLISSEMENT]",
      isDefault: true,
    },
    {
      name: "Événement Spécial",
      category: "evenement" as const,
      content: "🎉 Événement spécial le [DATE] ! [DESCRIPTION]. Réservations : [TELEPHONE]. [NOM_ETABLISSEMENT]",
      isDefault: true,
    },
    {
      name: "Rappel RDV",
      category: "rappel" as const,
      content: "📅 Rappel : RDV demain à [HEURE]. Merci de confirmer. [NOM_ETABLISSEMENT] - [TELEPHONE]",
      isDefault: true,
    },
    {
      name: "Programme Fidélité",
      category: "fidelite" as const,
      content: "⭐ Félicitations ! Vous avez gagné [POINTS] points fidélité. Prochaine récompense à [SEUIL] points ! [NOM_ETABLISSEMENT]",
      isDefault: true,
    },
  ];

  for (const template of templates) {
    await ctx.db.insert("templates", {
      businessId,
      ...template,
    });
  }
}

export const updateSmsCredits = mutation({
  args: {
    businessId: v.id("businesses"),
    creditsUsed: v.number(),
  },
  handler: async (ctx, args) => {
    const business = await ctx.db.get(args.businessId);
    if (!business) throw new Error("Établissement non trouvé");

    await ctx.db.patch(args.businessId, {
      smsCredits: Math.max(0, business.smsCredits - args.creditsUsed),
      totalSmsSent: business.totalSmsSent + args.creditsUsed,
    });
  },
});

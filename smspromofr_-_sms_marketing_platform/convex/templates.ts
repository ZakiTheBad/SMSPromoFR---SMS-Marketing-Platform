import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const listTemplates = query({
  args: {
    businessId: v.id("businesses"),
    category: v.optional(v.union(
      v.literal("promotion"),
      v.literal("menu_jour"),
      v.literal("evenement"),
      v.literal("rappel"),
      v.literal("fidelite")
    )),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    let query = ctx.db.query("templates").withIndex("by_business", (q) => q.eq("businessId", args.businessId));

    if (args.category) {
      query = ctx.db.query("templates").withIndex("by_business_and_category", (q) => 
        q.eq("businessId", args.businessId).eq("category", args.category!)
      );
    }

    return await query.collect();
  },
});

export const createTemplate = mutation({
  args: {
    businessId: v.id("businesses"),
    name: v.string(),
    category: v.union(
      v.literal("promotion"),
      v.literal("menu_jour"),
      v.literal("evenement"),
      v.literal("rappel"),
      v.literal("fidelite")
    ),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    return await ctx.db.insert("templates", {
      businessId: args.businessId,
      name: args.name,
      category: args.category,
      content: args.content,
      isDefault: false,
    });
  },
});

export const updateTemplate = mutation({
  args: {
    templateId: v.id("templates"),
    name: v.optional(v.string()),
    content: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    const template = await ctx.db.get(args.templateId);
    if (!template) throw new Error("Template non trouvé");

    // Verify business ownership
    const business = await ctx.db.get(template.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    const updateData: any = {};
    if (args.name !== undefined) updateData.name = args.name;
    if (args.content !== undefined) updateData.content = args.content;

    await ctx.db.patch(args.templateId, updateData);
  },
});

export const deleteTemplate = mutation({
  args: {
    templateId: v.id("templates"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    const template = await ctx.db.get(args.templateId);
    if (!template) throw new Error("Template non trouvé");

    // Verify business ownership
    const business = await ctx.db.get(template.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    // Don't allow deletion of default templates
    if (template.isDefault) {
      throw new Error("Impossible de supprimer un template par défaut");
    }

    await ctx.db.delete(args.templateId);
  },
});

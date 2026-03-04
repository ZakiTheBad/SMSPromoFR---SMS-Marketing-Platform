import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const listContacts = query({
  args: {
    businessId: v.id("businesses"),
    optedInOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    let query = ctx.db.query("contacts").withIndex("by_business", (q) => q.eq("businessId", args.businessId));

    if (args.optedInOnly) {
      query = ctx.db.query("contacts").withIndex("by_business_and_opted_in", (q) => 
        q.eq("businessId", args.businessId).eq("optedIn", true)
      );
    }

    return await query.collect();
  },
});

export const addContact = mutation({
  args: {
    businessId: v.id("businesses"),
    phone: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    // Clean phone number
    const cleanPhone = args.phone.replace(/\D/g, '');
    if (!cleanPhone.startsWith('33') && cleanPhone.length === 10) {
      // Add French country code
      const formattedPhone = '33' + cleanPhone.substring(1);
    } else if (cleanPhone.length !== 12) {
      throw new Error("Numéro de téléphone invalide");
    }

    // Check if contact already exists
    const existing = await ctx.db
      .query("contacts")
      .withIndex("by_business_and_phone", (q) => 
        q.eq("businessId", args.businessId).eq("phone", cleanPhone)
      )
      .first();

    if (existing) {
      throw new Error("Ce contact existe déjà");
    }

    return await ctx.db.insert("contacts", {
      businessId: args.businessId,
      phone: cleanPhone,
      firstName: args.firstName,
      lastName: args.lastName,
      optedIn: true, // New contacts are opted in by default
      optInDate: Date.now(),
      tags: args.tags || [],
    });
  },
});

export const updateOptInStatus = mutation({
  args: {
    contactId: v.id("contacts"),
    optedIn: v.boolean(),
  },
  handler: async (ctx, args) => {
    const contact = await ctx.db.get(args.contactId);
    if (!contact) throw new Error("Contact non trouvé");

    const updateData: any = {
      optedIn: args.optedIn,
    };

    if (args.optedIn) {
      updateData.optInDate = Date.now();
      updateData.optOutDate = undefined;
    } else {
      updateData.optOutDate = Date.now();
    }

    await ctx.db.patch(args.contactId, updateData);
  },
});

export const importContacts = mutation({
  args: {
    businessId: v.id("businesses"),
    contacts: v.array(v.object({
      phone: v.string(),
      firstName: v.optional(v.string()),
      lastName: v.optional(v.string()),
      tags: v.optional(v.array(v.string())),
    })),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    const results = {
      imported: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const contactData of args.contacts) {
      try {
        // Clean phone number
        let cleanPhone = contactData.phone.replace(/\D/g, '');
        if (!cleanPhone.startsWith('33') && cleanPhone.length === 10) {
          cleanPhone = '33' + cleanPhone.substring(1);
        }

        if (cleanPhone.length !== 12) {
          results.errors.push(`Numéro invalide: ${contactData.phone}`);
          continue;
        }

        // Check if contact already exists
        const existing = await ctx.db
          .query("contacts")
          .withIndex("by_business_and_phone", (q) => 
            q.eq("businessId", args.businessId).eq("phone", cleanPhone)
          )
          .first();

        if (existing) {
          results.skipped++;
          continue;
        }

        await ctx.db.insert("contacts", {
          businessId: args.businessId,
          phone: cleanPhone,
          firstName: contactData.firstName,
          lastName: contactData.lastName,
          optedIn: true,
          optInDate: Date.now(),
          tags: contactData.tags || [],
        });

        results.imported++;
      } catch (error) {
        results.errors.push(`Erreur pour ${contactData.phone}: ${error}`);
      }
    }

    return results;
  },
});

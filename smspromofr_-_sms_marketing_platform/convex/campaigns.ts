import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

export const listCampaigns = query({
  args: {
    businessId: v.id("businesses"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    return await ctx.db
      .query("campaigns")
      .withIndex("by_business", (q) => q.eq("businessId", args.businessId))
      .order("desc")
      .collect();
  },
});

export const createCampaign = mutation({
  args: {
    businessId: v.id("businesses"),
    name: v.string(),
    templateId: v.optional(v.id("templates")),
    content: v.string(),
    targetTags: v.optional(v.array(v.string())),
    scheduledFor: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    // Verify business ownership
    const business = await ctx.db.get(args.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    // Get target contacts
    let contacts = await ctx.db
      .query("contacts")
      .withIndex("by_business_and_opted_in", (q) => 
        q.eq("businessId", args.businessId).eq("optedIn", true)
      )
      .collect();

    // Filter by tags if specified
    if (args.targetTags && args.targetTags.length > 0) {
      contacts = contacts.filter(contact => 
        args.targetTags!.some(tag => contact.tags.includes(tag))
      );
    }

    const targetContacts = contacts.map(c => c._id);

    // Check SMS credits
    if (business.smsCredits < targetContacts.length) {
      throw new Error(`Crédits SMS insuffisants. Vous avez ${business.smsCredits} crédits, mais ${targetContacts.length} SMS sont nécessaires.`);
    }

    const campaignId = await ctx.db.insert("campaigns", {
      businessId: args.businessId,
      name: args.name,
      templateId: args.templateId,
      content: args.content,
      scheduledFor: args.scheduledFor,
      status: args.scheduledFor ? "scheduled" : "draft",
      targetContacts,
      totalRecipients: targetContacts.length,
      deliveredCount: 0,
      failedCount: 0,
    });

    return campaignId;
  },
});

export const sendCampaign = mutation({
  args: {
    campaignId: v.id("campaigns"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) throw new Error("Campagne non trouvée");

    // Verify business ownership
    const business = await ctx.db.get(campaign.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    if (campaign.status !== "draft" && campaign.status !== "scheduled") {
      throw new Error("Cette campagne ne peut pas être envoyée");
    }

    // Check SMS credits
    if (business.smsCredits < campaign.totalRecipients) {
      throw new Error(`Crédits SMS insuffisants. Vous avez ${business.smsCredits} crédits, mais ${campaign.totalRecipients} SMS sont nécessaires.`);
    }

    // Update campaign status
    await ctx.db.patch(args.campaignId, {
      status: "sending",
      sentAt: Date.now(),
    });

    // Schedule SMS sending
    await ctx.scheduler.runAfter(0, internal.sms.sendCampaignSms, {
      campaignId: args.campaignId,
    });

    return { success: true };
  },
});

export const getCampaignStats = query({
  args: {
    campaignId: v.id("campaigns"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Non authentifié");

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) throw new Error("Campagne non trouvée");

    // Verify business ownership
    const business = await ctx.db.get(campaign.businessId);
    if (!business || business.userId !== userId) {
      throw new Error("Accès non autorisé");
    }

    const deliveries = await ctx.db
      .query("smsDeliveries")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const stats = {
      total: campaign.totalRecipients,
      sent: deliveries.filter(d => d.status === "sent").length,
      delivered: deliveries.filter(d => d.status === "delivered").length,
      failed: deliveries.filter(d => d.status === "failed" || d.status === "undelivered").length,
      deliveryRate: 0,
    };

    if (stats.total > 0) {
      stats.deliveryRate = Math.round((stats.delivered / stats.total) * 100);
    }

    return { campaign, stats, deliveries };
  },
});

import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";

export const getCampaignData = internalQuery({
  args: {
    campaignId: v.id("campaigns"),
  },
  handler: async (ctx, args) => {
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) return null;

    const business = await ctx.db.get(campaign.businessId);
    if (!business) return null;

    const contacts = [];
    for (const contactId of campaign.targetContacts) {
      const contact = await ctx.db.get(contactId);
      if (contact && contact.optedIn) {
        contacts.push(contact);
      }
    }

    return {
      ...campaign,
      business,
      contacts,
    };
  },
});

export const recordDelivery = internalMutation({
  args: {
    campaignId: v.id("campaigns"),
    contactId: v.id("contacts"),
    phone: v.string(),
    status: v.union(v.literal("sent"), v.literal("delivered"), v.literal("failed"), v.literal("undelivered")),
    twilioSid: v.optional(v.string()),
    sentAt: v.number(),
    deliveredAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("smsDeliveries", args);
  },
});

export const updateCampaignStatus = internalMutation({
  args: {
    campaignId: v.id("campaigns"),
    status: v.union(v.literal("draft"), v.literal("scheduled"), v.literal("sending"), v.literal("sent"), v.literal("failed")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.campaignId, {
      status: args.status,
    });
  },
});

export const completeCampaign = internalMutation({
  args: {
    campaignId: v.id("campaigns"),
    deliveredCount: v.number(),
    failedCount: v.number(),
    businessId: v.id("businesses"),
    creditsUsed: v.number(),
  },
  handler: async (ctx, args) => {
    // Update campaign
    await ctx.db.patch(args.campaignId, {
      status: "sent",
      deliveredCount: args.deliveredCount,
      failedCount: args.failedCount,
    });

    // Update business SMS credits
    const business = await ctx.db.get(args.businessId);
    if (business) {
      await ctx.db.patch(args.businessId, {
        smsCredits: Math.max(0, business.smsCredits - args.creditsUsed),
        totalSmsSent: business.totalSmsSent + args.creditsUsed,
      });
    }
  },
});

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  businesses: defineTable({
    userId: v.id("users"),
    name: v.string(),
    type: v.union(v.literal("restaurant"), v.literal("commerce"), v.literal("service")),
    phone: v.string(),
    address: v.optional(v.string()),
    smsCredits: v.number(), // Freemium: 100 SMS
    totalSmsSent: v.number(),
  }).index("by_user", ["userId"]),

  contacts: defineTable({
    businessId: v.id("businesses"),
    phone: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    optedIn: v.boolean(),
    optInDate: v.optional(v.number()),
    optOutDate: v.optional(v.number()),
    tags: v.array(v.string()),
  }).index("by_business", ["businessId"])
    .index("by_business_and_phone", ["businessId", "phone"])
    .index("by_business_and_opted_in", ["businessId", "optedIn"]),

  templates: defineTable({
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
    isDefault: v.boolean(),
  }).index("by_business", ["businessId"])
    .index("by_business_and_category", ["businessId", "category"]),

  campaigns: defineTable({
    businessId: v.id("businesses"),
    name: v.string(),
    templateId: v.optional(v.id("templates")),
    content: v.string(),
    scheduledFor: v.optional(v.number()),
    sentAt: v.optional(v.number()),
    status: v.union(v.literal("draft"), v.literal("scheduled"), v.literal("sending"), v.literal("sent"), v.literal("failed")),
    targetContacts: v.array(v.id("contacts")),
    totalRecipients: v.number(),
    deliveredCount: v.number(),
    failedCount: v.number(),
  }).index("by_business", ["businessId"])
    .index("by_business_and_status", ["businessId", "status"]),

  smsDeliveries: defineTable({
    campaignId: v.id("campaigns"),
    contactId: v.id("contacts"),
    phone: v.string(),
    status: v.union(v.literal("sent"), v.literal("delivered"), v.literal("failed"), v.literal("undelivered")),
    twilioSid: v.optional(v.string()),
    sentAt: v.number(),
    deliveredAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  }).index("by_campaign", ["campaignId"])
    .index("by_contact", ["contactId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});

"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const sendCampaignSms = internalAction({
  args: {
    campaignId: v.id("campaigns"),
  },
  handler: async (ctx, args) => {
    const campaign = await ctx.runQuery(internal.smsHelpers.getCampaignData, {
      campaignId: args.campaignId,
    });

    if (!campaign) {
      throw new Error("Campagne non trouvée");
    }

    const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
      await ctx.runMutation(internal.smsHelpers.updateCampaignStatus, {
        campaignId: args.campaignId,
        status: "failed",
      });
      throw new Error("Configuration Twilio manquante");
    }

    // Import Twilio SDK
    const twilio = require('twilio');
    const client = twilio(twilioAccountSid, twilioAuthToken);

    let deliveredCount = 0;
    let failedCount = 0;

    // Process message content with business name
    const messageContent = campaign.content.replace(/\[NOM_ETABLISSEMENT\]/g, campaign.business.name);

    // Send SMS to each contact
    for (const contact of campaign.contacts) {
      try {
        const message = await client.messages.create({
          body: messageContent,
          from: twilioPhoneNumber,
          to: `+${contact.phone}`,
        });

        await ctx.runMutation(internal.smsHelpers.recordDelivery, {
          campaignId: args.campaignId,
          contactId: contact._id,
          phone: contact.phone,
          status: "sent",
          twilioSid: message.sid,
          sentAt: Date.now(),
        });

        deliveredCount++;
      } catch (error) {
        await ctx.runMutation(internal.smsHelpers.recordDelivery, {
          campaignId: args.campaignId,
          contactId: contact._id,
          phone: contact.phone,
          status: "failed",
          sentAt: Date.now(),
          errorMessage: error instanceof Error ? error.message : String(error),
        });

        failedCount++;
      }
    }

    // Update campaign status and business credits
    await ctx.runMutation(internal.smsHelpers.completeCampaign, {
      campaignId: args.campaignId,
      deliveredCount,
      failedCount,
      businessId: campaign.business._id,
      creditsUsed: deliveredCount,
    });
  },
});

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface StatsOverviewProps {
  business: any;
}

export function StatsOverview({ business }: StatsOverviewProps) {
  const contacts = useQuery(api.contacts.listContacts, { businessId: business._id });
  const campaigns = useQuery(api.campaigns.listCampaigns, { businessId: business._id });

  if (!contacts || !campaigns) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const optedInContacts = contacts.filter(c => c.optedIn).length;
  const sentCampaigns = campaigns.filter(c => c.status === "sent").length;
  const totalSent = campaigns.reduce((sum, c) => sum + (c.deliveredCount || 0), 0);

  const stats = [
    {
      label: "Contacts actifs",
      value: optedInContacts,
      total: contacts.length,
      icon: "👥",
      color: "blue",
    },
    {
      label: "Campagnes envoyées",
      value: sentCampaigns,
      total: campaigns.length,
      icon: "📢",
      color: "green",
    },
    {
      label: "SMS envoyés",
      value: totalSent,
      icon: "📱",
      color: "purple",
    },
    {
      label: "Crédits restants",
      value: business.smsCredits,
      icon: "💳",
      color: "orange",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistiques</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div key={index} className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {stat.value}
                    {stat.total && (
                      <span className="text-sm font-normal text-gray-500">
                        /{stat.total}
                      </span>
                    )}
                  </p>
                </div>
                <div className="text-2xl">{stat.icon}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {business.smsCredits < 20 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <span className="text-orange-600">⚠️</span>
            <h3 className="font-medium text-orange-800">Crédits SMS faibles</h3>
          </div>
          <p className="text-sm text-orange-700 mt-1">
            Il vous reste seulement {business.smsCredits} SMS. 
            Pensez à recharger votre compte pour continuer vos campagnes.
          </p>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <h3 className="font-medium text-gray-900 mb-4">Campagnes récentes</h3>
        {campaigns.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            Aucune campagne créée. Commencez par créer votre première campagne SMS !
          </p>
        ) : (
          <div className="space-y-3">
            {campaigns.slice(0, 5).map((campaign) => (
              <div key={campaign._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                <div>
                  <p className="font-medium text-gray-900">{campaign.name}</p>
                  <p className="text-sm text-gray-500">
                    {campaign.totalRecipients} destinataires
                  </p>
                </div>
                <div className="text-right">
                  <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                    campaign.status === "sent" ? "bg-green-100 text-green-800" :
                    campaign.status === "sending" ? "bg-blue-100 text-blue-800" :
                    campaign.status === "scheduled" ? "bg-yellow-100 text-yellow-800" :
                    campaign.status === "failed" ? "bg-red-100 text-red-800" :
                    "bg-gray-100 text-gray-800"
                  }`}>
                    {campaign.status === "sent" ? "Envoyé" :
                     campaign.status === "sending" ? "En cours" :
                     campaign.status === "scheduled" ? "Programmé" :
                     campaign.status === "failed" ? "Échec" :
                     "Brouillon"}
                  </span>
                  {campaign.sentAt && (
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(campaign.sentAt).toLocaleDateString('fr-FR')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

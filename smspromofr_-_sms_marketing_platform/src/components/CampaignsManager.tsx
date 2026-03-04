import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface CampaignsManagerProps {
  businessId: string;
}

export function CampaignsManager({ businessId }: CampaignsManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    templateId: "",
    content: "",
    targetTags: [] as string[],
    scheduledFor: "",
  });

  const campaigns = useQuery(api.campaigns.listCampaigns, { businessId: businessId as any });
  const templates = useQuery(api.templates.listTemplates, { businessId: businessId as any });
  const contacts = useQuery(api.contacts.listContacts, { businessId: businessId as any, optedInOnly: true });
  const campaignStats = useQuery(
    api.campaigns.getCampaignStats,
    selectedCampaign ? { campaignId: selectedCampaign as any } : "skip"
  );

  const createCampaign = useMutation(api.campaigns.createCampaign);
  const sendCampaign = useMutation(api.campaigns.sendCampaign);

  const handleTemplateChange = (templateId: string) => {
    const template = templates?.find(t => t._id === templateId);
    setFormData({
      ...formData,
      templateId,
      content: template?.content || "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const campaignId = await createCampaign({
        businessId: businessId as any,
        name: formData.name,
        templateId: formData.templateId ? formData.templateId as any : undefined,
        content: formData.content,
        targetTags: formData.targetTags.length > 0 ? formData.targetTags : undefined,
        scheduledFor: formData.scheduledFor ? new Date(formData.scheduledFor).getTime() : undefined,
      });
      
      toast.success("Campagne créée avec succès");
      setFormData({
        name: "",
        templateId: "",
        content: "",
        targetTags: [],
        scheduledFor: "",
      });
      setShowCreateForm(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  };

  const handleSendCampaign = async (campaignId: string) => {
    if (confirm("Êtes-vous sûr de vouloir envoyer cette campagne ?")) {
      try {
        await sendCampaign({ campaignId: campaignId as any });
        toast.success("Campagne envoyée !");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erreur");
      }
    }
  };

  if (!campaigns || !templates || !contacts) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Get unique tags from contacts
  const allTags = Array.from(new Set(contacts.flatMap(c => c.tags)));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Campagnes SMS</h2>
          <p className="text-sm text-gray-600">
            Créez et gérez vos campagnes de marketing SMS
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Nouvelle campagne
        </button>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-gray-900 mb-4">Créer une campagne</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la campagne *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Promo weekend"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Template (optionnel)
                </label>
                <select
                  value={formData.templateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Sélectionner un template</option>
                  {templates.map((template) => (
                    <option key={template._id} value={template._id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contenu du message *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                rows={4}
                placeholder="Votre message SMS..."
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.content.length} caractères
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cibler par tags (optionnel)
              </label>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <label key={tag} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.targetTags.includes(tag)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            targetTags: [...formData.targetTags, tag],
                          });
                        } else {
                          setFormData({
                            ...formData,
                            targetTags: formData.targetTags.filter(t => t !== tag),
                          });
                        }
                      }}
                      className="mr-2"
                    />
                    <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      {tag}
                    </span>
                  </label>
                ))}
              </div>
              {formData.targetTags.length === 0 && (
                <p className="text-xs text-gray-500 mt-1">
                  Tous les contacts abonnés seront ciblés
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Programmer l'envoi (optionnel)
              </label>
              <input
                type="datetime-local"
                value={formData.scheduledFor}
                onChange={(e) => setFormData({ ...formData, scheduledFor: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Créer la campagne
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Campaigns List */}
      <div className="bg-white rounded-lg border border-gray-200">
        {campaigns.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 mb-4">Aucune campagne créée</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Créer votre première campagne
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Campagne
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Destinataires
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statistiques
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {campaigns.map((campaign) => (
                  <tr key={campaign._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {campaign.name}
                        </div>
                        {campaign.sentAt && (
                          <div className="text-sm text-gray-500">
                            {new Date(campaign.sentAt).toLocaleDateString('fr-FR')}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {campaign.totalRecipients}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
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
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {campaign.status === "sent" && (
                        <div>
                          <div>✅ {campaign.deliveredCount}</div>
                          <div>❌ {campaign.failedCount}</div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      {(campaign.status === "draft" || campaign.status === "scheduled") && (
                        <button
                          onClick={() => handleSendCampaign(campaign._id)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Envoyer
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedCampaign(campaign._id)}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Campaign Stats Modal */}
      {selectedCampaign && campaignStats && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Statistiques - {campaignStats.campaign.name}
                </h3>
                <button
                  onClick={() => setSelectedCampaign(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{campaignStats.stats.total}</div>
                  <div className="text-sm text-gray-600">Total</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{campaignStats.stats.sent}</div>
                  <div className="text-sm text-gray-600">Envoyés</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{campaignStats.stats.delivered}</div>
                  <div className="text-sm text-gray-600">Livrés</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{campaignStats.stats.failed}</div>
                  <div className="text-sm text-gray-600">Échecs</div>
                </div>
              </div>

              <div className="mb-4">
                <h4 className="font-medium text-gray-900 mb-2">Contenu du message</h4>
                <div className="p-3 bg-gray-50 rounded border text-sm">
                  {campaignStats.campaign.content}
                </div>
              </div>

              {campaignStats.deliveries.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Détails des envois</h4>
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left">Téléphone</th>
                          <th className="px-3 py-2 text-left">Statut</th>
                          <th className="px-3 py-2 text-left">Heure</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {campaignStats.deliveries.map((delivery) => (
                          <tr key={delivery._id}>
                            <td className="px-3 py-2">+{delivery.phone}</td>
                            <td className="px-3 py-2">
                              <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                                delivery.status === "delivered" ? "bg-green-100 text-green-800" :
                                delivery.status === "sent" ? "bg-blue-100 text-blue-800" :
                                "bg-red-100 text-red-800"
                              }`}>
                                {delivery.status === "delivered" ? "Livré" :
                                 delivery.status === "sent" ? "Envoyé" :
                                 "Échec"}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              {new Date(delivery.sentAt).toLocaleTimeString('fr-FR')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface TemplatesManagerProps {
  businessId: string;
}

export function TemplatesManager({ businessId }: TemplatesManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "promotion" as const,
    content: "",
  });

  const templates = useQuery(api.templates.listTemplates, { businessId: businessId as any });
  const createTemplate = useMutation(api.templates.createTemplate);
  const updateTemplate = useMutation(api.templates.updateTemplate);
  const deleteTemplate = useMutation(api.templates.deleteTemplate);

  const categories = [
    { value: "promotion", label: "Promotion", icon: "🔥" },
    { value: "menu_jour", label: "Menu du jour", icon: "🍽️" },
    { value: "evenement", label: "Événement", icon: "🎉" },
    { value: "rappel", label: "Rappel", icon: "📅" },
    { value: "fidelite", label: "Fidélité", icon: "⭐" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await updateTemplate({
          templateId: editingTemplate._id,
          name: formData.name,
          content: formData.content,
        });
        toast.success("Template modifié avec succès");
        setEditingTemplate(null);
      } else {
        await createTemplate({
          businessId: businessId as any,
          name: formData.name,
          category: formData.category,
          content: formData.content,
        });
        toast.success("Template créé avec succès");
        setShowCreateForm(false);
      }
      setFormData({ name: "", category: "promotion", content: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  };

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      category: template.category,
      content: template.content,
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (templateId: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce template ?")) {
      try {
        await deleteTemplate({ templateId: templateId as any });
        toast.success("Template supprimé");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erreur");
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: "", category: "promotion", content: "" });
    setEditingTemplate(null);
    setShowCreateForm(false);
  };

  if (!templates) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Templates SMS</h2>
          <p className="text-sm text-gray-600">
            Créez et gérez vos modèles de messages
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Nouveau template
        </button>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-gray-900 mb-4">
            {editingTemplate ? "Modifier le template" : "Créer un template"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du template *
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
                  Catégorie *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!editingTemplate}
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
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
                placeholder="🔥 PROMO FLASH ! -20% sur tous nos produits aujourd'hui seulement ! Venez vite ! [NOM_ETABLISSEMENT]"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Variables disponibles: [NOM_ETABLISSEMENT], [TELEPHONE], [DATE], [HEURE], [PLAT], [PRIX]
              </p>
              <p className="text-xs text-gray-500">
                Limite: 160 caractères pour un SMS simple
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                {editingTemplate ? "Modifier" : "Créer"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((template) => {
          const category = categories.find(c => c.value === template.category);
          return (
            <div key={template._id} className="bg-white p-6 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{category?.icon}</span>
                  <div>
                    <h3 className="font-medium text-gray-900">{template.name}</h3>
                    <p className="text-xs text-gray-500">{category?.label}</p>
                  </div>
                </div>
                {template.isDefault && (
                  <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                    Défaut
                  </span>
                )}
              </div>
              
              <div className="mb-4">
                <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded border">
                  {template.content}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {template.content.length} caractères
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(template)}
                  className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                >
                  Modifier
                </button>
                {!template.isDefault && (
                  <button
                    onClick={() => handleDelete(template._id)}
                    className="px-3 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded hover:bg-red-50"
                  >
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {templates.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">Aucun template personnalisé</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Créer votre premier template
          </button>
        </div>
      )}
    </div>
  );
}

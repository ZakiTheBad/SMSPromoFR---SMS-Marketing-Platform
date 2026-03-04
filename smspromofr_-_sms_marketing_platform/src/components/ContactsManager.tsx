import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface ContactsManagerProps {
  businessId: string;
}

export function ContactsManager({ businessId }: ContactsManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  const [formData, setFormData] = useState({
    phone: "",
    firstName: "",
    lastName: "",
    tags: "",
  });
  const [importText, setImportText] = useState("");

  const contacts = useQuery(api.contacts.listContacts, { businessId: businessId as any });
  const addContact = useMutation(api.contacts.addContact);
  const importContacts = useMutation(api.contacts.importContacts);
  const updateOptIn = useMutation(api.contacts.updateOptInStatus);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addContact({
        businessId: businessId as any,
        phone: formData.phone,
        firstName: formData.firstName || undefined,
        lastName: formData.lastName || undefined,
        tags: formData.tags ? formData.tags.split(",").map(t => t.trim()) : undefined,
      });
      toast.success("Contact ajouté avec succès");
      setFormData({ phone: "", firstName: "", lastName: "", tags: "" });
      setShowAddForm(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'ajout");
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const lines = importText.trim().split("\n");
      const contactsData = lines.map(line => {
        const parts = line.split(",").map(p => p.trim());
        return {
          phone: parts[0],
          firstName: parts[1] || undefined,
          lastName: parts[2] || undefined,
          tags: parts[3] ? parts[3].split(";").map(t => t.trim()) : undefined,
        };
      }).filter(c => c.phone);

      const result = await importContacts({
        businessId: businessId as any,
        contacts: contactsData,
      });

      toast.success(`${result.imported} contacts importés, ${result.skipped} ignorés`);
      if (result.errors.length > 0) {
        toast.error(`${result.errors.length} erreurs lors de l'import`);
      }
      setImportText("");
      setShowImportForm(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'import");
    }
  };

  const handleOptInToggle = async (contactId: string, currentStatus: boolean) => {
    try {
      await updateOptIn({
        contactId: contactId as any,
        optedIn: !currentStatus,
      });
      toast.success(currentStatus ? "Contact désabonné" : "Contact réabonné");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  };

  if (!contacts) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const optedInContacts = contacts.filter(c => c.optedIn);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Contacts</h2>
          <p className="text-sm text-gray-600">
            {optedInContacts.length} contacts actifs sur {contacts.length} total
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowImportForm(true)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Importer
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Ajouter un contact
          </button>
        </div>
      </div>

      {/* Add Contact Form */}
      {showAddForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-gray-900 mb-4">Ajouter un contact</h3>
          <form onSubmit={handleAddContact} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Téléphone *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="06 12 34 56 78"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prénom
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Jean"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Dupont"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="vip, fidele"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Ajouter
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Import Form */}
      {showImportForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="font-medium text-gray-900 mb-4">Importer des contacts</h3>
          <form onSubmit={handleImport} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contacts (un par ligne)
              </label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                rows={6}
                placeholder="0612345678,Jean,Dupont,vip&#10;0687654321,Marie,Martin,fidele"
              />
              <p className="text-xs text-gray-500 mt-1">
                Format: téléphone,prénom,nom,tags (séparés par ;)
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Importer
              </button>
              <button
                type="button"
                onClick={() => setShowImportForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contacts List */}
      <div className="bg-white rounded-lg border border-gray-200">
        {contacts.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">Aucun contact pour le moment</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-2 text-blue-600 hover:text-blue-700 font-medium"
            >
              Ajouter votre premier contact
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Téléphone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tags
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {contacts.map((contact) => (
                  <tr key={contact._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {contact.firstName || contact.lastName 
                            ? `${contact.firstName || ""} ${contact.lastName || ""}`.trim()
                            : "Sans nom"
                          }
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      +{contact.phone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {contact.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        contact.optedIn 
                          ? "bg-green-100 text-green-800" 
                          : "bg-red-100 text-red-800"
                      }`}>
                        {contact.optedIn ? "Abonné" : "Désabonné"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleOptInToggle(contact._id, contact.optedIn)}
                        className={`${
                          contact.optedIn 
                            ? "text-red-600 hover:text-red-900" 
                            : "text-green-600 hover:text-green-900"
                        }`}
                      >
                        {contact.optedIn ? "Désabonner" : "Réabonner"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

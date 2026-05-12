"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X, Tag, StickyNote, ExternalLink, Copy, Check } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";

interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  cpfCnpj: string | null;
  notes: string | null;
  portalToken: string | null;
  tags: { tag: { id: string; name: string; color: string } }[];
}

interface TagData {
  id: string;
  name: string;
  color: string;
}

const emptyForm = { name: "", email: "", phone: "", cpfCnpj: "", notes: "" };

export default function ClientesPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [allTags, setAllTags] = useState<TagData[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [expandedNotes, setExpandedNotes] = useState<string | null>(null);
  const [showTagModal, setShowTagModal] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#6b7280");

  function loadCustomers(q = "") {
    const url = q ? `/api/customers?search=${encodeURIComponent(q)}` : "/api/customers";
    fetch(url)
      .then((r) => r.json())
      .then(setCustomers)
      .finally(() => setLoading(false));
  }

  function loadTags() {
    fetch("/api/tags")
      .then((r) => r.json())
      .then(setAllTags);
  }

  useEffect(() => {
    loadCustomers();
    loadTags();
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    loadCustomers(search);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      await fetch(`/api/customers/${editing}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    setForm(emptyForm);
    setEditing(null);
    setShowForm(false);
    loadCustomers(search);
  }

  function startEdit(c: Customer) {
    setForm({
      name: c.name,
      email: c.email || "",
      phone: c.phone,
      cpfCnpj: c.cpfCnpj || "",
      notes: c.notes || "",
    });
    setEditing(c.id);
    setShowForm(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja remover este cliente?")) return;
    await fetch(`/api/customers/${id}`, { method: "DELETE" });
    loadCustomers(search);
  }

  async function handleToggleTag(customerId: string, tagId: string, hasTag: boolean) {
    if (hasTag) {
      await fetch(`/api/customers/${customerId}/tags`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagId }),
      });
    } else {
      await fetch(`/api/customers/${customerId}/tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagId }),
      });
    }
    loadCustomers(search);
  }

  async function handleCreateTag() {
    if (!newTagName.trim()) return;
    await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTagName.trim(), color: newTagColor }),
    });
    setNewTagName("");
    loadTags();
  }

  async function handleDeleteTag(tagId: string) {
    await fetch(`/api/tags/${tagId}`, { method: "DELETE" });
    loadTags();
    loadCustomers(search);
  }

  async function handleCopyPortalLink(c: Customer) {
    let token = c.portalToken;
    if (!token) {
      const res = await fetch(`/api/customers/${c.id}/portal-token`, { method: "POST" });
      const data = await res.json();
      token = data.token;
      loadCustomers(search);
    }
    if (token) {
      copyToClipboard(`${window.location.origin}/portal/${c.id}?token=${encodeURIComponent(token)}`, c.id);
    }
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-muted text-sm mt-1">Gerencie seus clientes, tags e anotações</p>
        </div>
        <Tooltip text="Cadastrar um novo cliente">
          <button
            onClick={() => { setForm(emptyForm); setEditing(null); setShowForm(true); }}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
          >
            <Plus size={16} />
            Novo Cliente
          </button>
        </Tooltip>
      </div>

      <form onSubmit={handleSearch} className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, telefone ou email..."
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </form>

      {showForm && (
        <div className="bg-background rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">{editing ? "Editar Cliente" : "Novo Cliente"}</h2>
            <button onClick={() => { setShowForm(false); setEditing(null); }}>
              <X size={20} className="text-muted" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Telefone *</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required placeholder="(11) 99999-9999"
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">CPF/CNPJ</label>
              <input type="text" value={form.cpfCnpj} onChange={(e) => setForm({ ...form, cpfCnpj: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">
                <StickyNote size={14} className="inline mr-1" />
                Anotações privadas
              </label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2}
                placeholder="Ex: Prometeu pagar dia 15, ligou pedindo extensão..."
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm" />
            </div>
            <div className="md:col-span-2 flex justify-end gap-3">
              <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
                className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-surface">Cancelar</button>
              <button type="submit" className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover">
                {editing ? "Salvar" : "Criar Cliente"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted">Carregando...</div>
      ) : customers.length === 0 ? (
        <div className="text-center py-12 text-muted">
          <p>Nenhum cliente cadastrado</p>
          <p className="text-sm mt-1">Clique em &quot;Novo Cliente&quot; para começar</p>
        </div>
      ) : (
        <div className="bg-background rounded-xl border border-border divide-y divide-border">
          {customers.map((c) => (
            <div key={c.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium">{c.name}</p>
                    {c.tags.map((t) => (
                      <span key={t.tag.id} className="text-xs px-2 py-0.5 rounded-full text-white font-medium" style={{ backgroundColor: t.tag.color }}>
                        {t.tag.name}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-muted">
                    {c.phone}
                    {c.email && ` · ${c.email}`}
                  </p>
                  {c.notes && (
                    <p className="text-xs text-amber-700 bg-amber-50 mt-1 px-2 py-1 rounded inline-block max-w-md truncate">
                      📝 {c.notes.length > 60 ? c.notes.substring(0, 60) + "..." : c.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Tooltip text="Gerenciar tags do cliente">
                    <button onClick={() => setShowTagModal(c.id)} className="p-2 text-muted hover:text-purple-600 rounded-lg hover:bg-purple-50">
                      <Tag size={16} />
                    </button>
                  </Tooltip>
                  <Tooltip text="Editar dados do cliente">
                    <button onClick={() => startEdit(c)} className="p-2 text-muted hover:text-primary rounded-lg hover:bg-surface">
                      <Pencil size={16} />
                    </button>
                  </Tooltip>
                  {c.portalToken ? (
                    <Tooltip text="Copiar link do portal do cliente">
                      <button onClick={() => handleCopyPortalLink(c)} className="p-2 text-muted hover:text-green-600 rounded-lg hover:bg-green-50">
                        {copied === c.id ? <Check size={16} className="text-green-600" /> : <ExternalLink size={16} />}
                      </button>
                    </Tooltip>
                  ) : (
                    <Tooltip text="Gerar portal exclusivo para o cliente ver suas cobranças">
                      <button onClick={() => handleCopyPortalLink(c)} className="p-2 text-muted hover:text-blue-600 rounded-lg hover:bg-blue-50">
                        <ExternalLink size={16} />
                      </button>
                    </Tooltip>
                  )}
                  <Tooltip text="Remover cliente permanentemente">
                    <button onClick={() => handleDelete(c.id)} className="p-2 text-muted hover:text-danger rounded-lg hover:bg-red-50">
                      <Trash2 size={16} />
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showTagModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-2xl border border-border w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-semibold">Gerenciar Tags</h3>
              <button onClick={() => setShowTagModal(null)}>
                <X size={20} className="text-muted" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {allTags.map((tag) => {
                const hasTag = customers.find(c => c.id === showTagModal)?.tags.some(t => t.tag.id === tag.id);
                return (
                  <div key={tag.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color }} />
                      <span className="text-sm">{tag.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleToggleTag(showTagModal!, tag.id, !!hasTag)}
                        className={`text-xs px-3 py-1 rounded-full font-medium ${hasTag ? "bg-primary text-white" : "border border-border text-muted hover:bg-surface"}`}>
                        {hasTag ? "Ativo" : "Aplicar"}
                      </button>
                      <button onClick={() => handleDeleteTag(tag.id)} className="text-muted hover:text-danger">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="border-t border-border pt-3">
                <p className="text-xs text-muted mb-2">Nova tag</p>
                <div className="flex items-center gap-2">
                  <input type="color" value={newTagColor} onChange={(e) => setNewTagColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
                  <input type="text" value={newTagName} onChange={(e) => setNewTagName(e.target.value)} placeholder="Nome da tag"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  <button onClick={handleCreateTag} className="px-3 py-1.5 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary-hover">
                    Criar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

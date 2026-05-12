import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  Plus, Play, CheckCircle, Mail, Target, Clock,
  ChevronDown, X, AlertTriangle, Eye, MousePointer, Flag
} from 'lucide-react';

interface Template {
  id: string;
  name: string;
  category: string;
  subject: string;
  difficulty: string;
}

interface Campaign {
  id: string;
  name: string;
  description: string;
  status: string;
  target_count: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  template_id: string;
  phishing_templates?: Template;
}

interface Target {
  id: string;
  user_id: string;
  status: string;
  opened_at: string | null;
  clicked_at: string | null;
  reported_at: string | null;
  submitted_data_at: string | null;
  profiles?: { full_name: string; email: string };
}

export default function Campaigns() {
  const { profile } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orgUsers, setOrgUsers] = useState<any[]>([]);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTemplateId, setNewTemplateId] = useState('');
  const [newTargetIds, setNewTargetIds] = useState<string[]>([]);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'manager';

  useEffect(() => {
    if (profile?.organization_id) fetchData();
  }, [profile]);

  async function fetchData() {
    setLoading(true);
    try {
      const [campRes, tempRes, usersRes] = await Promise.all([
        supabase.from('campaigns').select('*, phishing_templates(*)').eq('organization_id', profile!.organization_id).order('created_at', { ascending: false }),
        supabase.from('phishing_templates').select('*').eq('organization_id', profile!.organization_id),
        supabase.from('profiles').select('id, full_name, department, risk_score').eq('organization_id', profile!.organization_id),
      ]);
      setCampaigns(campRes.data || []);
      setTemplates(tempRes.data || []);
      setOrgUsers(usersRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTargets(campaignId: string) {
    const { data } = await supabase
      .from('campaign_targets')
      .select('*, profiles(full_name, department)')
      .eq('campaign_id', campaignId);
    setTargets(data || []);
  }

  async function createCampaign() {
    if (!newName || !newTemplateId) return;
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/phishing-sim/campaigns`;
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newName,
          description: newDesc,
          template_id: newTemplateId,
          target_user_ids: newTargetIds,
        }),
      });
      if (res.ok) {
        setShowCreate(false);
        setNewName('');
        setNewDesc('');
        setNewTemplateId('');
        setNewTargetIds([]);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function launchCampaign(campaignId: string) {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/phishing-sim/campaigns/launch`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ campaign_id: campaignId }),
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  }

  async function completeCampaign(campaignId: string) {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/phishing-sim/campaigns/complete`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ campaign_id: campaignId }),
      });
      fetchData();
      setSelectedCampaign(null);
    } catch (err) {
      console.error(err);
    }
  }

  function openCampaignDetail(campaign: Campaign) {
    setSelectedCampaign(campaign);
    fetchTargets(campaign.id);
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Play className="w-3.5 h-3.5 text-emerald-400" />;
      case 'completed': return <CheckCircle className="w-3.5 h-3.5 text-slate-400" />;
      case 'scheduled': return <Clock className="w-3.5 h-3.5 text-blue-400" />;
      default: return <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      draft: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
      scheduled: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      active: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      completed: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    };
    return styles[status] || styles.draft;
  };

  const categoryLabel: Record<string, string> = {
    credential_harvest: 'Credential Harvest',
    ceo_fraud: 'CEO Fraud',
    malware: 'Malware Delivery',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Phishing Campaigns</h1>
          <p className="text-slate-400 mt-1">Design and deploy realistic phishing simulations</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-all"
          >
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Create Campaign</h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Campaign Name</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  placeholder="Q1 Security Awareness Test"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 h-20 resize-none"
                  placeholder="Optional description..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Template</label>
                <select
                  value={newTemplateId}
                  onChange={(e) => setNewTemplateId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  <option value="">Select a template</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({categoryLabel[t.category] || t.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Target Users</label>
                <div className="max-h-48 overflow-y-auto bg-slate-800 border border-slate-700 rounded-lg p-2 space-y-1">
                  {orgUsers.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newTargetIds.includes(u.id)}
                        onChange={(e) => {
                          if (e.target.checked) setNewTargetIds([...newTargetIds, u.id]);
                          else setNewTargetIds(newTargetIds.filter(id => id !== u.id));
                        }}
                        className="rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500/50"
                      />
                      <span className="text-sm text-white">{u.full_name || 'Unknown'}</span>
                      <span className="text-xs text-slate-400 ml-auto">{u.department}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-1">{newTargetIds.length} users selected</p>
              </div>

              <button
                onClick={createCampaign}
                disabled={!newName || !newTemplateId}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 disabled:text-emerald-300/50 text-white font-medium rounded-lg transition-all"
              >
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCampaign && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-white">{selectedCampaign.name}</h2>
                <p className="text-sm text-slate-400">{selectedCampaign.description || 'No description'}</p>
              </div>
              <button onClick={() => setSelectedCampaign(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 mb-6">
              <div className="p-3 bg-slate-800/50 rounded-lg text-center">
                <Mail className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-white">{targets.length}</p>
                <p className="text-xs text-slate-400">Sent</p>
              </div>
              <div className="p-3 bg-slate-800/50 rounded-lg text-center">
                <Eye className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-white">{targets.filter(t => t.opened_at).length}</p>
                <p className="text-xs text-slate-400">Opened</p>
              </div>
              <div className="p-3 bg-slate-800/50 rounded-lg text-center">
                <MousePointer className="w-4 h-4 text-red-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-white">{targets.filter(t => t.clicked_at).length}</p>
                <p className="text-xs text-slate-400">Clicked</p>
              </div>
              <div className="p-3 bg-slate-800/50 rounded-lg text-center">
                <Flag className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-white">{targets.filter(t => t.reported_at).length}</p>
                <p className="text-xs text-slate-400">Reported</p>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-medium text-slate-300 mb-3">Target Results</h3>
              <div className="space-y-2">
                {targets.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-white">{(t.profiles as any)?.full_name || 'Unknown'}</p>
                      <p className="text-xs text-slate-400">{(t.profiles as any)?.department || ''}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.reported_at && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Reported</span>}
                      {t.clicked_at && <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">Clicked</span>}
                      {t.opened_at && !t.clicked_at && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">Opened</span>}
                      {!t.opened_at && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20">No Action</span>}
                    </div>
                  </div>
                ))}
                {!targets.length && <p className="text-sm text-slate-500 text-center py-4">No targets yet</p>}
              </div>
            </div>

            <div className="flex gap-3">
              {selectedCampaign.status === 'draft' && isAdmin && (
                <button onClick={() => launchCampaign(selectedCampaign.id)} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" /> Launch Campaign
                </button>
              )}
              {selectedCampaign.status === 'active' && isAdmin && (
                <button onClick={() => completeCampaign(selectedCampaign.id)} className="flex-1 py-2.5 bg-slate-600 hover:bg-slate-500 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Complete Campaign
                </button>
              )}
              <button onClick={() => setSelectedCampaign(null)} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg transition-all">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {campaigns.map((c) => (
          <div
            key={c.id}
            onClick={() => openCampaignDetail(c)}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                  {statusIcon(c.status)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{c.name}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-slate-400">{c.phishing_templates?.name || 'Unknown template'}</span>
                    <span className="text-xs text-slate-600">|</span>
                    <span className="text-xs text-slate-400">{c.target_count} targets</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${statusBadge(c.status)}`}>
                  {c.status}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </div>
            </div>
          </div>
        ))}
        {!campaigns.length && (
          <div className="text-center py-16">
            <Target className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-400">No campaigns created yet</p>
            {isAdmin && <p className="text-sm text-slate-500 mt-1">Click "New Campaign" to get started</p>}
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  Shield, Users, Search,
  ChevronRight, TrendingUp, TrendingDown, Minus
} from 'lucide-react';

interface UserRisk {
  id: string;
  full_name: string;
  role: string;
  department: string;
  risk_score: number;
}

interface RiskEvent {
  id: string;
  event_type: string;
  risk_impact: number;
  created_at: string;
  campaign_id: string | null;
}

interface UserDetail {
  profile: UserRisk;
  events: RiskEvent[];
  click_rate: number;
  report_rate: number;
  campaign_history: any[];
  training_history: any[];
}

export default function RiskAssessment() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserRisk[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserRisk[]>([]);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterRisk, setFilterRisk] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.organization_id) fetchUsers();
  }, [profile]);

  useEffect(() => {
    let result = users;
    if (search) {
      result = result.filter(u => u.full_name.toLowerCase().includes(search.toLowerCase()));
    }
    if (filterDept) {
      result = result.filter(u => u.department === filterDept);
    }
    if (filterRisk) {
      if (filterRisk === 'low') result = result.filter(u => u.risk_score <= 30);
      else if (filterRisk === 'medium') result = result.filter(u => u.risk_score > 30 && u.risk_score <= 70);
      else if (filterRisk === 'high') result = result.filter(u => u.risk_score > 70);
    }
    setFilteredUsers(result);
  }, [users, search, filterDept, filterRisk]);

  async function fetchUsers() {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, role, department, risk_score')
        .eq('organization_id', profile!.organization_id)
        .order('risk_score', { ascending: false });
      setUsers(data || []);
      setFilteredUsers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchUserDetail(userId: string) {
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/risk-assessment/user/${userId}`;
      const res = await fetch(apiUrl, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      setSelectedUser(data);
    } catch (err) {
      console.error(err);
    }
  }

  const departments = [...new Set(users.map(u => u.department).filter(Boolean))];

  const riskColor = (score: number) => {
    if (score <= 30) return 'text-emerald-400';
    if (score <= 70) return 'text-amber-400';
    return 'text-red-400';
  };

  const riskBg = (score: number) => {
    if (score <= 30) return 'bg-emerald-500';
    if (score <= 70) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const riskLabel = (score: number) => {
    if (score <= 30) return 'Low';
    if (score <= 70) return 'Medium';
    return 'High';
  };

  const riskLabelBg = (score: number) => {
    if (score <= 30) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (score <= 70) return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-red-500/10 text-red-400 border-red-500/20';
  };

  const eventTypeLabel: Record<string, string> = {
    clicked: 'Clicked Phishing Link',
    opened: 'Opened Phishing Email',
    reported: 'Reported Phishing Email',
    submitted: 'Submitted Credentials',
    phishing_sent: 'Phishing Email Sent',
    completed_training: 'Completed Training',
    completed_quiz: 'Completed Quiz',
    failed_quiz: 'Failed Quiz',
  };

  const eventIcon = (_type: string, impact: number) => {
    if (impact > 0) return <TrendingUp className="w-4 h-4 text-red-400" />;
    if (impact < 0) return <TrendingDown className="w-4 h-4 text-emerald-400" />;
    return <Minus className="w-4 h-4 text-slate-400" />;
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
      <div>
        <h1 className="text-2xl font-bold text-white">User Risk Assessment</h1>
        <p className="text-slate-400 mt-1">Track individual click behavior, reporting patterns, and awareness levels</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            placeholder="Search users..."
          />
        </div>
        <select
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className="px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="">All Departments</option>
          {departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select
          value={filterRisk}
          onChange={(e) => setFilterRisk(e.target.value)}
          className="px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        >
          <option value="">All Risk Levels</option>
          <option value="low">Low Risk (0-30)</option>
          <option value="medium">Medium Risk (31-70)</option>
          <option value="high">High Risk (71-100)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-center">
          <p className="text-2xl font-bold text-emerald-400">{users.filter(u => u.risk_score <= 30).length}</p>
          <p className="text-sm text-slate-400">Low Risk</p>
        </div>
        <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl text-center">
          <p className="text-2xl font-bold text-amber-400">{users.filter(u => u.risk_score > 30 && u.risk_score <= 70).length}</p>
          <p className="text-sm text-slate-400">Medium Risk</p>
        </div>
        <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl text-center">
          <p className="text-2xl font-bold text-red-400">{users.filter(u => u.risk_score > 70).length}</p>
          <p className="text-sm text-slate-400">High Risk</p>
        </div>
      </div>

      <div className="space-y-2">
        {filteredUsers.map((u) => (
          <div
            key={u.id}
            onClick={() => fetchUserDetail(u.id)}
            className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-all cursor-pointer flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
                <span className="text-sm font-semibold text-white">{(u.full_name || '?')[0].toUpperCase()}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white">{u.full_name || 'Unknown'}</p>
                <p className="text-xs text-slate-400">{u.department || 'No dept'} &middot; {u.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full ${riskBg(u.risk_score)} rounded-full`} style={{ width: `${u.risk_score}%` }} />
                </div>
                <span className={`text-sm font-bold ${riskColor(u.risk_score)}`}>{u.risk_score}</span>
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${riskLabelBg(u.risk_score)}`}>
                {riskLabel(u.risk_score)}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </div>
          </div>
        ))}
        {!filteredUsers.length && (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-400">No users found</p>
          </div>
        )}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center">
                  <Shield className={`w-6 h-6 ${riskColor(selectedUser.profile.risk_score)}`} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">{selectedUser.profile.full_name || 'Unknown'}</h2>
                  <p className="text-sm text-slate-400">{selectedUser.profile.department} &middot; {selectedUser.profile.role}</p>
                </div>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-white text-xl">&times;</button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="p-4 bg-slate-800/50 rounded-lg text-center">
                <p className={`text-2xl font-bold ${riskColor(selectedUser.profile.risk_score)}`}>{selectedUser.profile.risk_score}</p>
                <p className="text-xs text-slate-400 mt-1">Risk Score</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-lg text-center">
                <p className="text-2xl font-bold text-red-400">{selectedUser.click_rate}%</p>
                <p className="text-xs text-slate-400 mt-1">Click Rate</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-lg text-center">
                <p className="text-2xl font-bold text-emerald-400">{selectedUser.report_rate}%</p>
                <p className="text-xs text-slate-400 mt-1">Report Rate</p>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-medium text-slate-300 mb-3">Risk Event History</h3>
              <div className="space-y-2">
                {selectedUser.events.slice(0, 20).map((e) => (
                  <div key={e.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {eventIcon(e.event_type, e.risk_impact)}
                      <div>
                        <p className="text-sm text-white">{eventTypeLabel[e.event_type] || e.event_type}</p>
                        <p className="text-xs text-slate-400">{new Date(e.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-medium ${e.risk_impact > 0 ? 'text-red-400' : e.risk_impact < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {e.risk_impact > 0 ? '+' : ''}{e.risk_impact}
                    </span>
                  </div>
                ))}
                {!selectedUser.events.length && <p className="text-sm text-slate-500 text-center py-4">No events recorded</p>}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-slate-300 mb-3">Training History</h3>
              <div className="space-y-2">
                {selectedUser.training_history.map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <p className="text-sm text-white">{t.training_modules?.title || 'Unknown'}</p>
                      <p className="text-xs text-slate-400">{t.status}</p>
                    </div>
                    {t.score !== null && t.score !== undefined && (
                      <span className={`text-sm font-medium ${Number(t.score) >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {t.score}%
                      </span>
                    )}
                  </div>
                ))}
                {!selectedUser.training_history.length && <p className="text-sm text-slate-500 text-center py-4">No training assigned</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

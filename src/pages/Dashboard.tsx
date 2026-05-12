import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  Shield, Users, AlertTriangle, TrendingDown, Target, Mail,
  BarChart3, ArrowUpRight, ArrowDownRight, Clock
} from 'lucide-react';

interface DashboardData {
  totalUsers: number;
  avgRiskScore: number;
  highRiskCount: number;
  lowRiskCount: number;
  activeCampaigns: number;
  totalCampaigns: number;
  clickRate: number;
  reportRate: number;
  recentCampaigns: any[];
  riskDistribution: { range: string; count: number }[];
  departmentRisk: { department: string; avg_risk: number; user_count: number }[];
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [profile]);

  async function fetchDashboardData() {
    if (!profile?.organization_id) return;
    try {
      const { data: users } = await supabase
        .from('profiles')
        .select('id, risk_score, department')
        .eq('organization_id', profile.organization_id);

      const { data: campaigns } = await supabase
        .from('campaigns')
        .select('id, name, status, created_at, target_count')
        .eq('organization_id', profile.organization_id)
        .order('created_at', { ascending: false });

      const { data: targets } = await supabase
        .from('campaign_targets')
        .select('id, clicked_at, reported_at, opened_at, campaign_id')
        .in('campaign_id', (campaigns || []).map((c: any) => c.id));

      const totalUsers = users?.length || 0;
      const avgRisk = totalUsers > 0
        ? Math.round(users!.reduce((s: number, u: any) => s + Number(u.risk_score), 0) / totalUsers)
        : 0;
      const highRisk = users?.filter((u: any) => Number(u.risk_score) >= 70).length || 0;
      const lowRisk = users?.filter((u: any) => Number(u.risk_score) <= 30).length || 0;
      const activeCampaigns = campaigns?.filter((c: any) => c.status === 'active').length || 0;
      const totalTargets = targets?.length || 0;
      const clickedTargets = targets?.filter((t: any) => t.clicked_at).length || 0;
      const reportedTargets = targets?.filter((t: any) => t.reported_at).length || 0;
      const clickRate = totalTargets > 0 ? Math.round((clickedTargets / totalTargets) * 100) : 0;
      const reportRate = totalTargets > 0 ? Math.round((reportedTargets / totalTargets) * 100) : 0;

      const riskDistribution = [
        { range: '0-20', count: users?.filter((u: any) => Number(u.risk_score) <= 20).length || 0 },
        { range: '21-40', count: users?.filter((u: any) => Number(u.risk_score) > 20 && Number(u.risk_score) <= 40).length || 0 },
        { range: '41-60', count: users?.filter((u: any) => Number(u.risk_score) > 40 && Number(u.risk_score) <= 60).length || 0 },
        { range: '61-80', count: users?.filter((u: any) => Number(u.risk_score) > 60 && Number(u.risk_score) <= 80).length || 0 },
        { range: '81-100', count: users?.filter((u: any) => Number(u.risk_score) > 80).length || 0 },
      ];

      const deptMap: Record<string, { total: number; sum: number }> = {};
      for (const u of users || []) {
        const dept = u.department || 'Unassigned';
        if (!deptMap[dept]) deptMap[dept] = { total: 0, sum: 0 };
        deptMap[dept].total++;
        deptMap[dept].sum += Number(u.risk_score);
      }
      const departmentRisk = Object.entries(deptMap).map(([dept, d]) => ({
        department: dept,
        avg_risk: Math.round(d.sum / d.total),
        user_count: d.total,
      }));

      setData({
        totalUsers,
        avgRiskScore: avgRisk,
        highRiskCount: highRisk,
        lowRiskCount: lowRisk,
        activeCampaigns,
        totalCampaigns: campaigns?.length || 0,
        clickRate,
        reportRate,
        recentCampaigns: (campaigns || []).slice(0, 5),
        riskDistribution,
        departmentRisk,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  const riskColor = (score: number) => {
    if (score <= 30) return 'text-emerald-400';
    if (score <= 60) return 'text-amber-400';
    return 'text-red-400';
  };

  const riskBg = (score: number) => {
    if (score <= 30) return 'bg-emerald-500/10 border-emerald-500/20';
    if (score <= 60) return 'bg-amber-500/10 border-amber-500/20';
    return 'bg-red-500/10 border-red-500/20';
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
        <p className="text-slate-400 mt-1">Real-time visibility into your organization's phishing resilience</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-xl border ${riskBg(data?.avgRiskScore || 50)}`}>
          <div className="flex items-center justify-between mb-3">
            <Shield className="w-5 h-5 text-slate-400" />
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${riskColor(data?.avgRiskScore || 50)}`}>
              {data?.avgRiskScore && data.avgRiskScore > 60 ? 'High' : data?.avgRiskScore && data.avgRiskScore > 30 ? 'Medium' : 'Low'}
            </span>
          </div>
          <p className="text-2xl font-bold text-white">{data?.avgRiskScore || 0}</p>
          <p className="text-sm text-slate-400 mt-1">Avg Risk Score</p>
        </div>

        <div className="p-5 rounded-xl border bg-slate-800/50 border-slate-700/50">
          <div className="flex items-center justify-between mb-3">
            <Users className="w-5 h-5 text-slate-400" />
            <span className="text-xs font-medium px-2 py-0.5 rounded-full text-emerald-400 bg-emerald-500/10">
              {data?.totalUsers || 0} total
            </span>
          </div>
          <p className="text-2xl font-bold text-white">{data?.highRiskCount || 0}</p>
          <p className="text-sm text-slate-400 mt-1">High Risk Users</p>
        </div>

        <div className="p-5 rounded-xl border bg-slate-800/50 border-slate-700/50">
          <div className="flex items-center justify-between mb-3">
            <Target className="w-5 h-5 text-slate-400" />
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${data?.clickRate && data.clickRate > 20 ? 'text-red-400 bg-red-500/10' : 'text-emerald-400 bg-emerald-500/10'}`}>
              {data?.clickRate && data.clickRate > 20 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {data?.clickRate || 0}%
            </span>
          </div>
          <p className="text-2xl font-bold text-white">{data?.clickRate || 0}%</p>
          <p className="text-sm text-slate-400 mt-1">Click Rate</p>
        </div>

        <div className="p-5 rounded-xl border bg-slate-800/50 border-slate-700/50">
          <div className="flex items-center justify-between mb-3">
            <Mail className="w-5 h-5 text-slate-400" />
            <span className="text-xs font-medium px-2 py-0.5 rounded-full text-blue-400 bg-blue-500/10">
              {data?.activeCampaigns || 0} active
            </span>
          </div>
          <p className="text-2xl font-bold text-white">{data?.totalCampaigns || 0}</p>
          <p className="text-sm text-slate-400 mt-1">Total Campaigns</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Risk Distribution</h2>
            <BarChart3 className="w-5 h-5 text-slate-500" />
          </div>
          <div className="space-y-3">
            {data?.riskDistribution.map((d) => {
              const maxCount = Math.max(...(data?.riskDistribution.map(r => r.count) || [1]), 1);
              const width = (d.count / maxCount) * 100;
              const barColor = d.range === '0-20' || d.range === '21-40'
                ? 'bg-emerald-500' : d.range === '41-60' ? 'bg-amber-500' : 'bg-red-500';
              return (
                <div key={d.range} className="flex items-center gap-3">
                  <span className="text-sm text-slate-400 w-12 text-right">{d.range}</span>
                  <div className="flex-1 h-6 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-500`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className="text-sm text-slate-300 w-8">{d.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Department Risk</h2>
            <AlertTriangle className="w-5 h-5 text-slate-500" />
          </div>
          <div className="space-y-3">
            {data?.departmentRisk.sort((a, b) => b.avg_risk - a.avg_risk).map((d) => (
              <div key={d.department} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-white">{d.department}</p>
                  <p className="text-xs text-slate-400">{d.user_count} users</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-bold ${riskColor(d.avg_risk)}`}>{d.avg_risk}</span>
                  <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${d.avg_risk <= 30 ? 'bg-emerald-500' : d.avg_risk <= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${d.avg_risk}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {(!data?.departmentRisk.length) && (
              <p className="text-sm text-slate-500 text-center py-4">No department data yet</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Recent Campaigns</h2>
            <Clock className="w-5 h-5 text-slate-500" />
          </div>
          <div className="space-y-3">
            {data?.recentCampaigns.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-white">{c.name}</p>
                  <p className="text-xs text-slate-400">{c.target_count} targets</p>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${statusBadge(c.status)}`}>
                  {c.status}
                </span>
              </div>
            ))}
            {(!data?.recentCampaigns.length) && (
              <p className="text-sm text-slate-500 text-center py-4">No campaigns yet</p>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Key Metrics</h2>
            <TrendingDown className="w-5 h-5 text-slate-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-800/50 rounded-lg text-center">
              <p className="text-2xl font-bold text-white">{data?.lowRiskCount || 0}</p>
              <p className="text-xs text-emerald-400 mt-1">Low Risk Users</p>
            </div>
            <div className="p-4 bg-slate-800/50 rounded-lg text-center">
              <p className="text-2xl font-bold text-white">{data?.highRiskCount || 0}</p>
              <p className="text-xs text-red-400 mt-1">High Risk Users</p>
            </div>
            <div className="p-4 bg-slate-800/50 rounded-lg text-center">
              <p className="text-2xl font-bold text-white">{data?.reportRate || 0}%</p>
              <p className="text-xs text-blue-400 mt-1">Report Rate</p>
            </div>
            <div className="p-4 bg-slate-800/50 rounded-lg text-center">
              <p className="text-2xl font-bold text-white">{data?.activeCampaigns || 0}</p>
              <p className="text-xs text-amber-400 mt-1">Active Campaigns</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

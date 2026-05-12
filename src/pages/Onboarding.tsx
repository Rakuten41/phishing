import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Building2, Loader2, CheckCircle } from 'lucide-react';

export default function Onboarding() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('employee');

  useEffect(() => {
    if (profile?.organization_id) {
      setDone(true);
    }
  }, [profile]);

  async function handleSetup() {
    setLoading(true);
    try {
      const { data: org } = await supabase
        .from('organizations')
        .select('id')
        .eq('name', 'Acme Corp')
        .maybeSingle();

      const orgId = org?.id || 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

      await supabase.from('profiles').upsert({
        id: user!.id,
        full_name: user!.user_metadata?.full_name || user!.email?.split('@')[0] || '',
        role,
        department,
        organization_id: orgId,
        risk_score: 50,
      });

      setDone(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">You're all set!</h2>
          <p className="text-slate-400">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4">
            <Building2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Complete Your Profile</h1>
          <p className="text-slate-400 mt-1">Join your organization to get started</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">Select department</option>
              <option value="Engineering">Engineering</option>
              <option value="Marketing">Marketing</option>
              <option value="Sales">Sales</option>
              <option value="Finance">Finance</option>
              <option value="HR">Human Resources</option>
              <option value="Operations">Operations</option>
              <option value="Legal">Legal</option>
              <option value="Executive">Executive</option>
            </select>
          </div>

          <button
            onClick={handleSetup}
            disabled={loading || !department}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 disabled:text-emerald-300/50 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Join Organization'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

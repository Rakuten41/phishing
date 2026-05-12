import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const path = url.pathname.replace("/risk-assessment", "");

    if (req.method === "GET" && path === "/overview") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile) {
        return new Response(JSON.stringify({ error: "Profile not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: orgUsers } = await supabase
        .from("profiles")
        .select("id, full_name, role, department, risk_score")
        .eq("organization_id", profile.organization_id)
        .order("risk_score", { ascending: false });

      const { data: riskEvents } = await supabase
        .from("risk_events")
        .select("event_type, risk_impact, created_at, user_id")
        .in("user_id", (orgUsers || []).map((u: { id: string }) => u.id))
        .order("created_at", { ascending: false })
        .limit(100);

      const { data: campaigns } = await supabase
        .from("campaigns")
        .select("id, name, status, created_at")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false });

      const totalUsers = orgUsers?.length || 0;
      const avgRisk = totalUsers > 0
        ? orgUsers!.reduce((sum: number, u: { risk_score: number }) => sum + Number(u.risk_score), 0) / totalUsers
        : 0;
      const highRiskCount = orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) >= 70).length || 0;
      const lowRiskCount = orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) <= 30).length || 0;

      const riskDistribution = [
        { range: "0-20", count: orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) <= 20).length || 0 },
        { range: "21-40", count: orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) > 20 && Number(u.risk_score) <= 40).length || 0 },
        { range: "41-60", count: orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) > 40 && Number(u.risk_score) <= 60).length || 0 },
        { range: "61-80", count: orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) > 60 && Number(u.risk_score) <= 80).length || 0 },
        { range: "81-100", count: orgUsers?.filter((u: { risk_score: number }) => Number(u.risk_score) > 80).length || 0 },
      ];

      const departmentRisk: Record<string, { total: number; sum: number }> = {};
      for (const u of orgUsers || []) {
        const dept = u.department || "Unassigned";
        if (!departmentRisk[dept]) departmentRisk[dept] = { total: 0, sum: 0 };
        departmentRisk[dept].total++;
        departmentRisk[dept].sum += Number(u.risk_score);
      }

      const departmentAvgRisk = Object.entries(departmentRisk).map(([dept, data]) => ({
        department: dept,
        avg_risk: Math.round(data.sum / data.total),
        user_count: data.total,
      }));

      return new Response(JSON.stringify({
        total_users: totalUsers,
        avg_risk_score: Math.round(avgRisk),
        high_risk_count: highRiskCount,
        low_risk_count: lowRiskCount,
        risk_distribution: riskDistribution,
        department_risk: departmentAvgRisk,
        recent_events: riskEvents || [],
        campaigns: campaigns || [],
        users: orgUsers || [],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "GET" && path.startsWith("/user/")) {
      const targetUserId = path.replace("/user/", "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, full_name, role, department, risk_score, organization_id")
        .eq("id", targetUserId)
        .maybeSingle();

      if (!profile) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: events } = await supabase
        .from("risk_events")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false })
        .limit(50);

      const { data: targets } = await supabase
        .from("campaign_targets")
        .select("campaign_id, status, clicked_at, reported_at, opened_at, submitted_data_at, campaigns(name)")
        .eq("user_id", targetUserId);

      const { data: training } = await supabase
        .from("training_assignments")
        .select("id, status, score, module_id, training_modules(title)")
        .eq("user_id", targetUserId);

      const clickRate = targets?.length
        ? targets.filter((t: { clicked_at: string | null }) => t.clicked_at).length / targets.length * 100
        : 0;
      const reportRate = targets?.length
        ? targets.filter((t: { reported_at: string | null }) => t.reported_at).length / targets.length * 100
        : 0;

      return new Response(JSON.stringify({
        profile,
        events: events || [],
        campaign_history: targets || [],
        training_history: training || [],
        click_rate: Math.round(clickRate),
        report_rate: Math.round(reportRate),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/recalculate") {
      const body = await req.json();
      const { user_id } = body;

      const { data: events } = await supabase
        .from("risk_events")
        .select("risk_impact")
        .eq("user_id", user_id);

      const baseScore = 50;
      const totalImpact = (events || []).reduce((sum: number, e: { risk_impact: number }) => sum + Number(e.risk_impact), 0);
      const newScore = Math.max(0, Math.min(100, baseScore + totalImpact));

      await supabase
        .from("profiles")
        .update({ risk_score: newScore, updated_at: new Date().toISOString() })
        .eq("id", user_id);

      return new Response(JSON.stringify({ risk_score: newScore }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

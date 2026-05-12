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
    const path = url.pathname.replace("/training", "");

    if (req.method === "GET" && path === "/modules") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile) {
        return new Response(JSON.stringify({ error: "Profile not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: modules } = await supabase
        .from("training_modules")
        .select("*")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false });

      return new Response(JSON.stringify({ modules }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/modules") {
      const body = await req.json();
      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile || !["admin", "manager"].includes(profile.role)) {
        return new Response(JSON.stringify({ error: "Insufficient permissions" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: module, error } = await supabase
        .from("training_modules")
        .insert({
          ...body,
          organization_id: profile.organization_id,
        })
        .select()
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ module }), {
        status: 201,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/assign") {
      const body = await req.json();
      const { user_id, module_id } = body;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile || !["admin", "manager"].includes(profile.role)) {
        return new Response(JSON.stringify({ error: "Insufficient permissions" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: assignment, error } = await supabase
        .from("training_assignments")
        .insert({
          user_id,
          module_id,
          assigned_by: user.id,
          status: "assigned",
        })
        .select()
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ assignment }), {
        status: 201,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/complete") {
      const body = await req.json();
      const { assignment_id, score } = body;

      const { data: assignment } = await supabase
        .from("training_assignments")
        .select("id, user_id, module_id")
        .eq("id", assignment_id)
        .maybeSingle();

      if (!assignment) {
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase
        .from("training_assignments")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          score: score !== undefined ? score : null,
        })
        .eq("id", assignment_id);

      const riskImpact = score !== undefined && score >= 80 ? -10 : score !== undefined && score < 60 ? 5 : -5;

      await supabase.from("risk_events").insert({
        user_id: assignment.user_id,
        event_type: score !== undefined ? "completed_quiz" : "completed_training",
        event_data: { module_id: assignment.module_id, score },
        risk_impact: riskImpact,
      });

      const { data: profile } = await supabase
        .from("profiles")
        .select("risk_score")
        .eq("id", assignment.user_id)
        .maybeSingle();

      if (profile) {
        const newScore = Math.max(0, Math.min(100, Number(profile.risk_score) + riskImpact));
        await supabase
          .from("profiles")
          .update({ risk_score: newScore, updated_at: new Date().toISOString() })
          .eq("id", assignment.user_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "GET" && path === "/my-assignments") {
      const { data: assignments } = await supabase
        .from("training_assignments")
        .select("id, status, score, assigned_at, completed_at, training_modules(id, title, description, category, content_type, duration_minutes, difficulty)")
        .eq("user_id", user.id)
        .order("assigned_at", { ascending: false });

      return new Response(JSON.stringify({ assignments }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/auto-assign") {
      const body = await req.json();
      const { risk_threshold } = body;

      const { data: profile } = await supabase
        .from("profiles")
        .select("organization_id, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile || !["admin", "manager"].includes(profile.role)) {
        return new Response(JSON.stringify({ error: "Insufficient permissions" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: highRiskUsers } = await supabase
        .from("profiles")
        .select("id, risk_score")
        .eq("organization_id", profile.organization_id)
        .gte("risk_score", risk_threshold || 70);

      const { data: modules } = await supabase
        .from("training_modules")
        .select("id")
        .eq("organization_id", profile.organization_id)
        .eq("category", "phishing");

      if (!highRiskUsers?.length || !modules?.length) {
        return new Response(JSON.stringify({ assigned: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let assigned = 0;
      for (const u of highRiskUsers) {
        for (const m of modules.slice(0, 2)) {
          const { data: existing } = await supabase
            .from("training_assignments")
            .select("id")
            .eq("user_id", u.id)
            .eq("module_id", m.id)
            .maybeSingle();

          if (!existing) {
            await supabase.from("training_assignments").insert({
              user_id: u.id,
              module_id: m.id,
              assigned_by: user.id,
              status: "assigned",
            });
            assigned++;
          }
        }
      }

      return new Response(JSON.stringify({ assigned }), {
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

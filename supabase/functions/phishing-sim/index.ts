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
    const path = url.pathname.replace("/phishing-sim", "");

    if (req.method === "POST" && path === "/campaigns") {
      const body = await req.json();
      const { name, description, template_id, target_user_ids, scheduled_at } = body;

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

      const { data: campaign, error: campaignError } = await supabase
        .from("campaigns")
        .insert({
          name,
          description,
          template_id,
          organization_id: profile.organization_id,
          created_by: user.id,
          status: scheduled_at ? "scheduled" : "draft",
          scheduled_at: scheduled_at || null,
          target_count: target_user_ids?.length || 0,
        })
        .select()
        .single();

      if (campaignError) {
        return new Response(JSON.stringify({ error: campaignError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (target_user_ids?.length) {
        const targets = target_user_ids.map((uid: string) => ({
          campaign_id: campaign.id,
          user_id: uid,
          status: "sent",
          sent_at: new Date().toISOString(),
        }));

        await supabase.from("campaign_targets").insert(targets);

        for (const uid of target_user_ids) {
          await supabase.from("risk_events").insert({
            user_id: uid,
            campaign_id: campaign.id,
            event_type: "phishing_sent",
            event_data: { campaign_name: name },
            risk_impact: 0,
          });
        }
      }

      return new Response(JSON.stringify({ campaign }), {
        status: 201,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/track") {
      const body = await req.json();
      const { campaign_id, user_id, action } = body;

      const validActions = ["opened", "clicked", "reported", "submitted"];
      if (!validActions.includes(action)) {
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const updateField = `${action}_at`;
      const { data: target } = await supabase
        .from("campaign_targets")
        .select("id, status")
        .eq("campaign_id", campaign_id)
        .eq("user_id", user_id)
        .maybeSingle();

      if (!target) {
        return new Response(JSON.stringify({ error: "Target not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase
        .from("campaign_targets")
        .update({
          [updateField]: new Date().toISOString(),
          status: action === "submitted" ? "submitted" : action,
        })
        .eq("id", target.id);

      const riskImpactMap: Record<string, number> = {
        opened: 5,
        clicked: 15,
        submitted: 25,
        reported: -20,
      };

      await supabase.from("risk_events").insert({
        user_id,
        campaign_id,
        event_type: action,
        event_data: { action, campaign_id },
        risk_impact: riskImpactMap[action],
      });

      const { data: profile } = await supabase
        .from("profiles")
        .select("risk_score")
        .eq("id", user_id)
        .maybeSingle();

      if (profile) {
        const newScore = Math.max(0, Math.min(100, profile.risk_score + riskImpactMap[action]));
        await supabase
          .from("profiles")
          .update({ risk_score: newScore, updated_at: new Date().toISOString() })
          .eq("id", user_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/campaigns/launch") {
      const body = await req.json();
      const { campaign_id } = body;

      const { data: campaign } = await supabase
        .from("campaigns")
        .select("id, status, organization_id")
        .eq("id", campaign_id)
        .maybeSingle();

      if (!campaign) {
        return new Response(JSON.stringify({ error: "Campaign not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase
        .from("campaigns")
        .update({
          status: "active",
          started_at: new Date().toISOString(),
        })
        .eq("id", campaign_id);

      await supabase
        .from("campaign_targets")
        .update({ sent_at: new Date().toISOString(), status: "sent" })
        .eq("campaign_id", campaign_id)
        .is("sent_at", null);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/campaigns/complete") {
      const body = await req.json();
      const { campaign_id } = body;

      await supabase
        .from("campaigns")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", campaign_id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "GET" && path === "/templates") {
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

      const { data: templates } = await supabase
        .from("phishing_templates")
        .select("*")
        .eq("organization_id", profile.organization_id);

      return new Response(JSON.stringify({ templates }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" && path === "/templates") {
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

      const { data: template, error } = await supabase
        .from("phishing_templates")
        .insert({
          ...body,
          organization_id: profile.organization_id,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ template }), {
        status: 201,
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

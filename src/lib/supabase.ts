import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient<any, any, "namwon"> | null = null;

/**
 * Server-only Supabase client.
 * All database access goes through the service role key on the server, so the
 * key never reaches the browser and no public RLS policy is required.
 */
export function db(): SupabaseClient<any, any, "namwon"> {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase 환경변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)가 설정되지 않았습니다.",
    );
  }

  cached = createClient<any, "namwon", "namwon">(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // 이 사이트는 같은 Supabase 프로젝트 안의 전용 스키마(`namwon`)만 쓴다.
    // 무료 플랜 활성 프로젝트 2개 한도에 걸려, 봉명리 여행(public)과 데이터를 분리해 두었다.
    db: { schema: "namwon" },
    global: { headers: { "x-application-name": "namwon-hwaeom" } },
  });

  return cached;
}

export function hasDatabaseConfig(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

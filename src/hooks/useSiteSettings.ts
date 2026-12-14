import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export function useSiteSettings() {
 return useQuery({queryKey:['site-settings'],queryFn:async()=>{const {data,error}=await supabase.from('site_settings').select('*').eq('id',1).single();if(error)throw error;return data;},staleTime:15_000,refetchInterval:30_000});
}

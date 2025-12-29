import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// API helpers for local server
export const invokeLocalAPI = async <T = any>(
  endpoint: string,
  body: Record<string, any>
): Promise<{ data: T | null; error: string | null }> => {
  try {
    console.log(`Calling local API: http://localhost:3001/api/${endpoint}`);
    const response = await fetch(`http://localhost:3001/api/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Local API ${endpoint} error:`, errorText);
      return { data: null, error: `Server error: ${response.status}` };
    }
    
    const data = await response.json();
    return { data, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error occurred';
    console.error(`Local API ${endpoint} exception:`, message);
    return { data: null, error: message };
  }
};

// Keep Supabase functions for fallback
export const invokeEdgeFunction = async <T = any>(
  functionName: string,
  body: Record<string, any>
): Promise<{ data: T | null; error: string | null }> => {
  try {
    const { data, error } = await supabase.functions.invoke(functionName, { body });
    
    if (error) {
      console.error(`Edge function ${functionName} error:`, error);
      return { data: null, error: error.message };
    }
    
    return { data, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error occurred';
    console.error(`Edge function ${functionName} exception:`, message);
    return { data: null, error: message };
  }
};

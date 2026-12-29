export default async (req) => {
  if (req.method !== 'POST') return new Response(JSON.stringify({error:'Method not allowed'}),{status:405,headers:{'content-type':'application/json'}});
  const target = process.env.GOOGLE_SHEETS_WEBAPP_URL;
  const secret = process.env.SHEETS_SYNC_SECRET;
  if (!target || !secret) return new Response(JSON.stringify({synced:false,reason:'Sheet sync is not configured'}),{status:200,headers:{'content-type':'application/json'}});
  try {
    const payload = await req.json();
    const response = await fetch(target,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...payload,_sync_secret:secret})});
    const text = await response.text();
    if (!response.ok) throw new Error(text || `Google Apps Script HTTP ${response.status}`);
    return new Response(JSON.stringify({synced:true}),{status:200,headers:{'content-type':'application/json'}});
  } catch (error) {
    console.error('Sheet sync failed:', error);
    return new Response(JSON.stringify({synced:false,error:'Sheet sync failed'}),{status:200,headers:{'content-type':'application/json'}});
  }
};

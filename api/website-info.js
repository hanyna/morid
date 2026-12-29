// Public read-only endpoint. No credentials or private user data are returned.
async function json(url,headers){
  const r=await fetch(url,{headers,signal:AbortSignal.timeout(6500)});
  if(!r.ok)throw new Error("upstream "+r.status);
  return r.json();
}
module.exports=async function(req,res){
  // This endpoint returns public data only. Allow the canonical site to read it across origins.
  res.setHeader("Access-Control-Allow-Origin","https://hanyna.github.io");
  if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"method_not_allowed"});}
  const info={version:null,assets:{},notices:[],fetchedAt:new Date().toISOString()};
  const github=json("https://api.github.com/repos/hanyna/morid/releases/latest",{"Accept":"application/vnd.github+json","User-Agent":"morid-website"});
  const notices=process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY ?
    json(process.env.SUPABASE_URL+"/rest/v1/website_notices?select=title,body&published=eq.true&order=created_at.desc&limit=5",{"apikey":process.env.SUPABASE_PUBLISHABLE_KEY}) : Promise.reject(new Error("not configured"));
  const [g,n]=await Promise.allSettled([github,notices]);
  if(g.status==="fulfilled"){
    const release=g.value,version=String(release.tag_name||"").replace(/^v/,"");
    if(/^\d+\.\d+(?:\.\d+)?$/.test(version)&&!release.draft&&!release.prerelease&&Array.isArray(release.assets)){
      info.version=version;
      for(const [kind,name] of [["installer","setup"],["update","update"]]){
        const a=release.assets.find(x=>x.name==="morid_"+name+"_"+version+".exe");
        if(a&&Number.isSafeInteger(a.size)&&a.size>0&&Number.isSafeInteger(a.download_count)&&a.download_count>=0)info.assets[kind]={size:a.size,downloads:a.download_count};
      }
    }
  }
  if(n.status==="fulfilled"&&Array.isArray(n.value))info.notices=n.value.filter(x=>typeof x.title==="string"&&typeof x.body==="string").slice(0,5).map(({title,body})=>({title,body}));
  if(info.version&&info.assets.installer&&info.assets.update&&n.status==="fulfilled")res.setHeader("Cache-Control","public, s-maxage=300, stale-while-revalidate=600");
  else res.setHeader("Cache-Control","no-store");
  return res.status(200).json(info);
};

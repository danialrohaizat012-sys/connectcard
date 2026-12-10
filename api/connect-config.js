module.exports = function handler(req, res) {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  res.setHeader('Cache-Control','no-store');
  if (!url || !key || !key.startsWith('sb_publishable_')) return res.status(503).json({error:'Connect Card belum disambungkan.'});
  return res.json({url,key});
};

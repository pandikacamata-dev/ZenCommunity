
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
const sql = neon(process.env.DATABASE_URL || '');
const secret = process.env.SESSION_SECRET || '';
const enc = x => Buffer.from(x).toString('base64url');
function token(u){const p=enc(JSON.stringify({id:Number(u.id),name:u.username,role:u.role,exp:Date.now()+6048e5}));return p+'.'+crypto.createHmac('sha256',secret).update(p).digest('base64url')}
function current(req){try{const c=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('zen='));if(!c)return null;const [p,s]=decodeURIComponent(c.slice(4)).split('.');const h=crypto.createHmac('sha256',secret).update(p).digest();const b=Buffer.from(s,'base64url');if(b.length!==h.length||!crypto.timingSafeEqual(b,h))return null;const u=JSON.parse(Buffer.from(p,'base64url'));return u.exp>Date.now()?u:null}catch{return null}}
function reply(res,status,data){res.status(status).setHeader('Cache-Control','no-store').json(data)}
function cookie(res,t){res.setHeader('Set-Cookie',`zen=${encodeURIComponent(t)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`)}
async function init(){await sql`CREATE TABLE IF NOT EXISTS users(id BIGSERIAL PRIMARY KEY,username TEXT UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user')`;await sql`CREATE TABLE IF NOT EXISTS mods(id BIGSERIAL PRIMARY KEY,name TEXT NOT NULL,link TEXT NOT NULL)`;await sql`ALTER TABLE mods ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT ''`;await sql`ALTER TABLE mods ADD COLUMN IF NOT EXISTS image TEXT NOT NULL DEFAULT ''`;await sql`ALTER TABLE mods ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;await sql`CREATE TABLE IF NOT EXISTS mod_ratings(id BIGSERIAL PRIMARY KEY,mod_id BIGINT NOT NULL REFERENCES mods(id) ON DELETE CASCADE,user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),UNIQUE(mod_id,user_id))`;await sql`CREATE OR REPLACE FUNCTION zen_register(n TEXT,p TEXT) RETURNS TABLE(id BIGINT,username TEXT,role TEXT) LANGUAGE plpgsql AS $$ DECLARE rid BIGINT; r TEXT; BEGIN PERFORM pg_advisory_xact_lock(827364); r:=CASE WHEN NOT EXISTS(SELECT 1 FROM users) THEN 'admin' ELSE 'user' END; INSERT INTO users(username,password,role) VALUES(n,p,r) RETURNING users.id INTO rid; RETURN QUERY SELECT rid,n,r; END; $$`}
export default async function handler(req,res){
 try{
  if(!process.env.DATABASE_URL||secret.length<32) return reply(res,500,{error:'Atur DATABASE_URL dan SESSION_SECRET (minimal 32 karakter) di Vercel.'});
  await init(); const u=current(req); const action=req.body?.action;
  if(req.method==='GET'&&req.url.startsWith('/api/me')) return reply(res,200,{user:u?{username:u.name,role:u.role}:null});
  if(req.method==='GET'&&req.url.startsWith('/api/admin/stats')){if(!u)return reply(res,401,{error:'Login dulu.'});if(u.role!=='admin')return reply(res,403,{error:'Khusus admin.'});const a=await sql`SELECT COUNT(*)::int AS members,COUNT(*) FILTER (WHERE role='admin')::int AS admins FROM users`;const b=await sql`SELECT COUNT(*)::int AS files FROM mods`;const c=await sql`SELECT username,role FROM users ORDER BY username ASC`;return reply(res,200,{members:a[0].members,admins:a[0].admins,files:b[0].files,users:c})}
  if(req.method==='GET'&&req.url.startsWith('/api/mods')){const mods=await sql`SELECT m.id,m.name,m.link,m.description,m.image,m.created_at,COALESCE((SELECT ROUND(AVG(r.rating)::numeric,1) FROM mod_ratings r WHERE r.mod_id=m.id),0) AS average_rating,(SELECT COUNT(*) FROM mod_ratings r WHERE r.mod_id=m.id) AS rating_count,(SELECT r.rating FROM mod_ratings r WHERE r.mod_id=m.id AND r.user_id=${u?.id||0} LIMIT 1) AS my_rating FROM mods m ORDER BY m.id DESC`;return reply(res,200,{mods})}
  if(req.method!=='POST')return reply(res,405,{error:'Method tidak diizinkan.'});
  const origin=req.headers.origin;if(origin&&new URL(origin).host!==req.headers.host)return reply(res,403,{error:'Origin tidak valid.'});
  if(req.url.startsWith('/api/auth')){
   if(action==='logout'){res.setHeader('Set-Cookie','zen=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');return reply(res,200,{ok:true})}
   const n=String(req.body?.username||'').trim(),p=String(req.body?.password||'');
   if(!/^[A-Za-z0-9_]{3,20}$/.test(n)||p.length<8||p.length>72)return reply(res,400,{error:'Username 3-20 karakter; password 8-72 karakter.'});
   if(action==='register'){const hash=await bcrypt.hash(p,12);const rows=await sql`SELECT * FROM zen_register(${n},${hash})`;const x=rows[0];cookie(res,token(x));return reply(res,201,{user:{username:x.username,role:x.role}})}
   if(action==='login'){const rows=await sql`SELECT * FROM users WHERE lower(username)=lower(${n}) LIMIT 1`;const x=rows[0];if(!x||!await bcrypt.compare(p,x.password))return reply(res,401,{error:'Username atau password salah.'});cookie(res,token(x));return reply(res,200,{user:{username:x.username,role:x.role}})}
   return reply(res,400,{error:'Aksi tidak dikenal.'})
  }
  if(req.url.startsWith('/api/rating')){if(!u)return reply(res,401,{error:'Login dulu untuk memberi rating.'});const id=Number(req.body?.id),rating=Number(req.body?.rating);if(!Number.isSafeInteger(id)||id<1||!Number.isInteger(rating)||rating<1||rating>5)return reply(res,400,{error:'Rating harus 1 sampai 5.'});const exists=await sql`SELECT id FROM mods WHERE id=${id} LIMIT 1`;if(!exists.length)return reply(res,404,{error:'File tidak ditemukan.'});await sql`INSERT INTO mod_ratings(mod_id,user_id,rating) VALUES(${id},${u.id},${rating}) ON CONFLICT(mod_id,user_id) DO UPDATE SET rating=EXCLUDED.rating,created_at=NOW()`;return reply(res,200,{ok:true})}
  if(req.url.startsWith('/api/mods')){if(!u)return reply(res,401,{error:'Login dulu.'});if(u.role!=='admin')return reply(res,403,{error:'Khusus admin.'});
   if(action==='add'){const n=String(req.body?.name||'').trim(),l=String(req.body?.link||'').trim(),d=String(req.body?.description||'').trim(),im=String(req.body?.image||'');let url;try{url=new URL(l)}catch{}if(!n||n.length>120||!url||url.protocol!=='https:'||d.length>1000)return reply(res,400,{error:'Nama, description, dan link HTTPS harus valid.'});if(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(im)||im.length>850000)return reply(res,400,{error:'Gambar tidak valid atau terlalu besar. Coba pilih gambar lain.'});await sql`INSERT INTO mods(name,link,description,image) VALUES(${n},${l},${d},${im})`;return reply(res,201,{ok:true})}
   if(action==='delete'){await sql`DELETE FROM mods WHERE id=${Number(req.body?.id)}`;return reply(res,200,{ok:true})}
  }
  return reply(res,404,{error:'Tidak ditemukan.'})
 }catch(e){console.error(e);if(e.code==='23505')return reply(res,409,{error:'Username sudah dipakai.'});return reply(res,500,{error:'Kesalahan server/database. Periksa konfigurasi Vercel.'})}
}
